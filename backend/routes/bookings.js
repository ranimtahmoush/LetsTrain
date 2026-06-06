const express = require('express');
const Booking = require('../models/Booking');
const Trainer = require('../models/Trainer');
const auth = require('../middleware/auth');

const router = express.Router();

async function populateBookingResponse(booking) {
  await booking.populate('client', 'name email');
  await booking.populate('trainer');
  await booking.populate('trainerUser', 'name email');
  await booking.populate('goal');
  return booking;
}

const SLOT_STEP_MINUTES = 30;
const DAY_START_MINUTES = 9 * 60;
const DAY_END_MINUTES = 18 * 60;

function normalizeDateKey(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDayBounds(dateKey) {
  const [year, month, day] = String(dateKey).split('-').map((part) => parseInt(part, 10));
  const start = new Date(year, month - 1, day);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

function parseTimeToMinutes(time) {
  const [hours, minutes] = String(time || '').split(':').map((part) => parseInt(part, 10));
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function buildRequiredSlots(startMinutes, durationMinutes) {
  const requiredSlots = [];
  for (let minute = startMinutes; minute < startMinutes + durationMinutes; minute += SLOT_STEP_MINUTES) {
    requiredSlots.push(minutesToTime(minute));
  }
  return requiredSlots;
}

function rangesOverlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

async function getAvailableSlotsForDate(trainer, trainerUserId, dateKey, durationMinutes, excludedBookingId = null) {
  const normalizedDateKey = normalizeDateKey(dateKey);
  if (!normalizedDateKey || !trainer) return [];

  const publishedDay = (trainer.availability || []).find((entry) => entry.date === normalizedDateKey);
  const publishedSlotsSource = publishedDay
    ? (publishedDay.slots || [])
    : (trainer.availabilityTemplate || []);
  const publishedSlots = new Set(publishedSlotsSource.map((slot) => String(slot)));
  if (!publishedSlots.size) return [];

  const { start, end } = getDayBounds(normalizedDateKey);
  const bookedQuery = {
    trainerUser: trainerUserId,
    date: { $gte: start, $lt: end },
    status: { $in: ['confirmed', 'pending'] },
  };

  if (excludedBookingId) {
    bookedQuery._id = { $ne: excludedBookingId };
  }

  const bookings = await Booking.find(bookedQuery);
  const bookedRanges = bookings
    .map((booking) => {
      const startMinutes = parseTimeToMinutes(booking.time);
      const duration = parseInt(booking.duration, 10);
      if (startMinutes === null || Number.isNaN(duration)) return null;
      return {
        start: startMinutes,
        end: startMinutes + duration,
      };
    })
    .filter(Boolean);

  const availableSlots = [];
  for (let startMinutes = DAY_START_MINUTES; startMinutes <= DAY_END_MINUTES - durationMinutes; startMinutes += SLOT_STEP_MINUTES) {
    const requiredSlots = buildRequiredSlots(startMinutes, durationMinutes);
    const isPublished = requiredSlots.every((slot) => publishedSlots.has(slot));
    if (!isPublished) continue;

    const overlapsBookedSlot = bookedRanges.some((bookingRange) => (
      rangesOverlap(startMinutes, startMinutes + durationMinutes, bookingRange.start, bookingRange.end)
    ));
    if (overlapsBookedSlot) continue;

    availableSlots.push(minutesToTime(startMinutes));
  }

  return availableSlots;
}

// Get bookings for user
router.get('/', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({
      $or: [{ client: req.user.id }, { trainerUser: req.user.id }]
    }).populate('client', 'name email').populate('trainer').populate('trainerUser', 'name email').populate('goal').sort({ date: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get bookings for a specific trainer
router.get('/trainer/:trainerId', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ trainerUser: req.params.trainerId })
      .populate('client', 'name email')
      .populate('trainer')
      .sort({ date: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get available time slots for a trainer on a specific date
router.get('/availability/:trainerId/:date', async (req, res) => {
  try {
    const { trainerId, date } = req.params;
    const duration = parseInt(req.query.duration || '60', 10);

    if (![30, 45, 60].includes(duration)) {
      return res.status(400).json({ msg: 'Invalid duration' });
    }

    const trainer = await Trainer.findOne({ user: trainerId, status: 'approved' });
    if (!trainer) {
      return res.json({ availableSlots: [] });
    }

    const availableSlots = await getAvailableSlotsForDate(trainer, trainerId, date, duration);
    res.json({ availableSlots });
  } catch (err) {
    console.error('Availability error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// Create booking
router.post('/', auth, async (req, res) => {
  if (!['client', 'trainer'].includes(req.user.role)) return res.status(403).json({ msg: 'Access denied - only registered users can book' });

  const { trainerId, date, time, duration, notes } = req.body;
  
  if (!trainerId || !date || !time || !duration) {
    return res.status(400).json({ msg: 'Missing required fields: trainerId, date, time, duration' });
  }

  if (![30, 45, 60].includes(parseInt(duration))) {
    return res.status(400).json({ msg: 'Duration must be 30, 45, or 60 minutes' });
  }

  try {
    // Find the trainer
    const trainer = await Trainer.findOne({ user: trainerId, status: 'approved' });
    if (!trainer) return res.status(404).json({ msg: 'Trainer not found' });

    const durationMinutes = parseInt(duration, 10);
    const normalizedDateKey = normalizeDateKey(date);
    if (!normalizedDateKey) {
      return res.status(400).json({ msg: 'Invalid date format' });
    }
    const availableSlots = await getAvailableSlotsForDate(trainer, trainerId, normalizedDateKey, durationMinutes);

    if (!availableSlots.includes(time)) {
      return res.status(400).json({ msg: 'Selected time is not available for this trainer on that date' });
    }

    // Calculate price
    const durationHours = durationMinutes / 60;
    const totalPrice = trainer.pricePerSession * durationHours;

    const booking = new Booking({
      client: req.user.id,
      trainer: trainer._id,
      trainerUser: trainerId,
      date: getDayBounds(normalizedDateKey).start,
      time,
      duration: durationMinutes,
      price: totalPrice,
      notes: notes || ''
    });

    await booking.save();
    const populatedBooking = await populateBookingResponse(booking);

    res.json(populatedBooking);
  } catch (err) {
    console.error('Booking creation error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// Update booking status
router.put('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('client', 'name email').populate('trainerUser', 'name email');
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    // Check authorization
    if (req.user.role === 'trainer') {
      if (booking.trainerUser._id.toString() !== req.user.id) {
        return res.status(403).json({ msg: 'Access denied' });
      }
    } else if (req.user.role === 'client') {
      if (booking.client._id.toString() !== req.user.id) {
        return res.status(403).json({ msg: 'Access denied' });
      }
    }

    // Track old status to detect changes
    const oldStatus = booking.status;

    // Update status
    const allowedStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (req.body.status) {
      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({ msg: 'Invalid booking status' });
      }
      booking.status = req.body.status;
    }

    // Update notes if provided
    if (req.body.notes !== undefined) {
      booking.notes = req.body.notes;
    }

    booking.updatedAt = Date.now();
    await booking.save();
    const populatedBooking = await populateBookingResponse(booking);
    const responseBooking = populatedBooking.toObject();

    if (req.body.status === 'confirmed') {
      responseBooking.message = 'Booking accepted. The client will see it as confirmed.';
    } else if (req.body.status === 'cancelled' && req.user.role === 'trainer') {
      responseBooking.message = 'Booking request rejected. The client will see it as declined.';
      // Emit cancellation notification to client
      const io = req.app.get('io');
      io.to(booking.client._id.toString()).emit('bookingCancelled', {
        bookingId: booking._id,
        trainerName: booking.trainerUser.name,
        clientId: booking.client._id.toString(),
        date: booking.date,
        time: booking.time,
        message: `${booking.trainerUser.name} has cancelled the booking`
      });
    } else if (req.body.status === 'cancelled') {
      responseBooking.message = 'Booking cancelled.';
    } else {
      responseBooking.message = 'Booking updated.';
    }

    res.json(responseBooking);
  } catch (err) {
    console.error('Booking status update error:', err);
    res.status(500).json({ msg: 'Could not update this booking. Please try again.' });
  }
});

// Cancel booking
router.delete('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('client', 'name email').populate('trainerUser', 'name email');
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    // Check authorization
    if (booking.client._id.toString() !== req.user.id && booking.trainerUser._id.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Access denied' });
    }

    const wasCancellledByTrainer = booking.trainerUser._id.toString() === req.user.id;
    const clientId = booking.client._id.toString();
    const trainerId = booking.trainerUser._id.toString();

    booking.status = 'cancelled';
    booking.updatedAt = Date.now();
    await booking.save();

    // Emit notification via Socket.io
    const io = req.app.get('io');
    if (io) {
      const notificationData = {
        bookingId: booking._id,
        trainerName: booking.trainerUser.name,
        clientName: booking.client.name,
        date: booking.date,
        time: booking.time,
        cancelledBy: wasCancellledByTrainer ? 'trainer' : 'client',
        message: wasCancellledByTrainer 
          ? `${booking.trainerUser.name} has cancelled your booking for ${new Date(booking.date).toLocaleDateString()} at ${booking.time}`
          : `Your booking with ${booking.trainerUser.name} has been cancelled`
      };

      // Notify the appropriate party
      if (wasCancellledByTrainer) {
        // Trainer cancelled - notify client
        io.to(clientId).emit('bookingCancelled', notificationData);
        io.to(`user_${clientId}`).emit('bookingCancelled', notificationData);
      } else {
        // Client cancelled - notify trainer
        io.to(trainerId).emit('bookingCancelled', notificationData);
        io.to(`user_${trainerId}`).emit('bookingCancelled', notificationData);
      }
    }

    res.json({ msg: 'Booking cancelled', booking });
  } catch (err) {
    console.error('Cancel booking error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// Propose new booking time (trainer only)
router.post('/:id/propose-time', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('trainerUser');
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    // Check if current user is the trainer for this booking
    const isTrainer = booking.trainerUser._id.toString() === String(req.user.id);

    if (!isTrainer) {
      return res.status(403).json({ msg: 'Access denied - only the trainer can propose new times' });
    }

    const { proposedDate, proposedTime } = req.body;
    if (!proposedDate || !proposedTime) {
      return res.status(400).json({ msg: 'proposedDate and proposedTime are required' });
    }

    // Validate date format - proposedDate should be a valid date string
    const propDateKey = normalizeDateKey(proposedDate);
    if (!propDateKey) {
      return res.status(400).json({ msg: 'Invalid date format. Please provide a valid date.' });
    }
    const trainer = await Trainer.findOne({ user: booking.trainerUser._id, status: 'approved' });
    if (!trainer) {
      return res.status(404).json({ msg: 'Trainer not found' });
    }

    const availableSlots = await getAvailableSlotsForDate(
      trainer,
      booking.trainerUser._id,
      propDateKey,
      parseInt(booking.duration, 10),
      booking._id
    );

    if (!availableSlots.includes(proposedTime)) {
      return res.status(400).json({ msg: 'Proposed time slot is not available' });
    }

    booking.proposedDate = getDayBounds(propDateKey).start;
    booking.proposedTime = proposedTime;
    booking.updatedAt = Date.now();
    await booking.save();

    // Reload and populate fields for response
    const updatedBooking = await Booking.findById(booking._id)
      .populate('trainer')
      .populate('trainerUser', 'name email');

    res.json(updatedBooking);
  } catch (err) {
    console.error('Propose time error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// Accept proposed time (client only)
router.post('/:id/accept-proposal', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    // Only client can accept proposal
    if (booking.client.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Access denied - only client can accept proposals' });
    }

    if (!booking.proposedDate || !booking.proposedTime) {
      return res.status(400).json({ msg: 'No proposed time available' });
    }

    // Update booking with proposed time
    booking.date = booking.proposedDate;
    booking.time = booking.proposedTime;
    booking.status = 'confirmed';
    booking.proposedDate = null;
    booking.proposedTime = null;
    booking.updatedAt = Date.now();
    await booking.save();
    const populatedBooking = await populateBookingResponse(booking);

    res.json(populatedBooking);
  } catch (err) {
    console.error('Accept proposal error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// Reject proposed time (client only)
router.post('/:id/reject-proposal', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ msg: 'Booking not found' });

    // Only client can reject proposal
    if (booking.client.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Access denied - only client can reject proposals' });
    }

    // Clear proposed time
    booking.proposedDate = null;
    booking.proposedTime = null;
    booking.updatedAt = Date.now();
    await booking.save();
    const populatedBooking = await populateBookingResponse(booking);

    res.json(populatedBooking);
  } catch (err) {
    console.error('Reject proposal error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

module.exports = router;
