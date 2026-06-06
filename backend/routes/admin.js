const express = require('express');
const Trainer = require('../models/Trainer');
const User = require('../models/User');
const adminAuth = require('../middleware/adminAuth');
const { resolveProfilePicture } = require('../utils/profilePicture');

const router = express.Router();

function withResolvedProfilePicture(trainerDoc) {
  if (!trainerDoc) return trainerDoc;

  const trainer = typeof trainerDoc.toObject === 'function' ? trainerDoc.toObject({ virtuals: true }) : { ...trainerDoc };
  const userPicture = trainer.user?.profilePicture || '';
  const trainerPicture = trainer.profilePicture || '';
  const name = trainer.user?.name || trainer.name || 'Trainer';

  trainer.profilePicture = resolveProfilePicture({ trainerPicture, userPicture, name });
  trainer.user = trainer.user ? { ...trainer.user, profilePicture: userPicture || trainer.profilePicture } : trainer.user;

  return trainer;
}

// Test endpoint - check if admin is authenticated
router.get('/test', adminAuth, async (req, res) => {
  try {
    res.json({ msg: 'Admin authenticated successfully', user: req.user });
  } catch (err) {
    res.status(500).json({ msg: 'Error' });
  }
});

// Get all pending trainer signups
router.get('/pending-trainers', adminAuth, async (req, res) => {
  try {
    const pendingTrainers = await Trainer.find({ status: 'pending' })
      .populate('user', 'name email phone location instagram tiktok profilePicture')
      .sort({ createdAt: -1 });
    
    res.json(pendingTrainers.map(withResolvedProfilePicture));
  } catch (err) {
    console.error('Error fetching pending trainers:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get all trainers (for admin dashboard overview)
router.get('/all-trainers', adminAuth, async (req, res) => {
  try {
    const allTrainers = await Trainer.find()
      .populate('user', 'name email phone location profilePicture')
      .sort({ status: 1, createdAt: -1 });
    
    res.json(allTrainers.map(withResolvedProfilePicture));
  } catch (err) {
    console.error('Error fetching all trainers:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Approve a trainer
router.put('/trainers/:trainerId/approve', adminAuth, async (req, res) => {
  try {
    const trainer = await Trainer.findByIdAndUpdate(
      req.params.trainerId,
      { status: 'approved', verified: true },
      { new: true }
    ).populate('user', 'name email profilePicture');

    if (!trainer) {
      return res.status(404).json({ msg: 'Trainer not found' });
    }

    res.json({ msg: 'Trainer approved successfully', trainer: withResolvedProfilePicture(trainer) });
  } catch (err) {
    console.error('Error approving trainer:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Reject a trainer
router.put('/trainers/:trainerId/reject', adminAuth, async (req, res) => {
  const { reason } = req.body;
  
  try {
    const trainer = await Trainer.findByIdAndUpdate(
      req.params.trainerId,
      { status: 'rejected' },
      { new: true }
    ).populate('user', 'name email profilePicture');

    if (!trainer) {
      return res.status(404).json({ msg: 'Trainer not found' });
    }

    // TODO: Send email to trainer explaining rejection reason

    res.json({ msg: 'Trainer rejected', trainer: withResolvedProfilePicture(trainer), reason });
  } catch (err) {
    console.error('Error rejecting trainer:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get trainer details for admin review
router.get('/trainers/:trainerId', adminAuth, async (req, res) => {
  try {
    const trainer = await Trainer.findById(req.params.trainerId)
      .populate('user', 'name email phone location instagram tiktok profilePicture');

    if (!trainer) {
      return res.status(404).json({ msg: 'Trainer not found' });
    }

    res.json(withResolvedProfilePicture(trainer));
  } catch (err) {
    console.error('Error fetching trainer details:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
