import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, 
  Container, 
  Typography, 
  Card, 
  CardContent, 
  Chip, 
  CircularProgress, 
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Snackbar
} from '@mui/material';
import { useAuth } from './AuthContext';
import axios from 'axios';
import io from 'socket.io-client';
import EventIcon from '@mui/icons-material/Event';
import PersonIcon from '@mui/icons-material/Person';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const MyBookings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [classBookings, setClassBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelDialog, setCancelDialog] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [proposalDialog, setProposalDialog] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [leaveClassDialog, setLeaveClassDialog] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'info' });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchBookings();
  }, [user, navigate]);

  // Listen for booking cancellation notifications
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.on('connect', () => {
      if (user) {
        socket.emit('joinUserRoom', { userId: user._id || user.id });
      }
    });

    socket.on('bookingCancelled', (data) => {
      console.log('Booking cancelled notification received:', data);
      setNotification({
        open: true,
        message: data.message || `${data.trainerName} has cancelled your booking scheduled for ${new Date(data.date).toLocaleDateString()} at ${data.time}`,
        severity: 'warning'
      });
      // Refresh bookings to show updated status
      setTimeout(() => fetchBookings(), 1000);
    });

    return () => {
      socket.off('bookingCancelled');
      socket.off('connect');
      socket.disconnect();
    };
  }, [user]);

  const fetchBookings = async () => {
    try {
      const token = localStorage.getItem('token');
      const [bookingsRes, classesRes] = await Promise.all([
        axios.get('/api/bookings', {
          headers: { 'x-auth-token': token }
        }),
        axios.get('http://localhost:5000/api/classes/client/my-bookings', {
          headers: { 'x-auth-token': token }
        })
      ]);
      setBookings(bookingsRes.data);
      setClassBookings(classesRes.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to fetch bookings');
      setBookings([]);
      setClassBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelClick = (booking) => {
    setSelectedBooking(booking);
    setCancelDialog(true);
  };

  const handleCancelBooking = async () => {
    if (!selectedBooking) return;
    try {
      setError('');
      const token = localStorage.getItem('token');
      await axios.delete(`/api/bookings/${selectedBooking._id}`, {
        headers: { 'x-auth-token': token }
      });
      setBookings(bookings.filter(b => b._id !== selectedBooking._id));
      setCancelDialog(false);
      setSelectedBooking(null);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to cancel booking');
    }
  };

  const handleAcceptProposal = async (bookingId) => {
    try {
      setError('');
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `/api/bookings/${bookingId}/accept-proposal`,
        {},
        { headers: { 'x-auth-token': token } }
      );
      setBookings(bookings.map(b => b._id === bookingId ? response.data : b));
      setProposalDialog(false);
      setSelectedProposal(null);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to accept proposal');
    }
  };

  const handleRejectProposal = async (bookingId) => {
    try {
      setError('');
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `/api/bookings/${bookingId}/reject-proposal`,
        {},
        { headers: { 'x-auth-token': token } }
      );
      setBookings(bookings.map(b => b._id === bookingId ? response.data : b));
      setProposalDialog(false);
      setSelectedProposal(null);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to reject proposal');
    }
  };

  const handleLeaveClassClick = (classItem) => {
    setSelectedClass(classItem);
    setLeaveClassDialog(true);
  };

  const handleLeaveClass = async () => {
    if (!selectedClass) return;
    try {
      setError('');
      const token = localStorage.getItem('token');
      await axios.post(
        `http://localhost:5000/api/classes/${selectedClass._id}/leave`,
        {},
        { headers: { 'x-auth-token': token } }
      );
      setClassBookings(classBookings.filter(c => c._id !== selectedClass._id));
      setLeaveClassDialog(false);
      setSelectedClass(null);
    } catch (err) {
      setError(err.response?.data?.msg || 'Failed to leave class');
    }
  };

  const pendingBookings = bookings.filter(b => b.status === 'pending');
  const confirmedBookings = bookings.filter(b => b.status === 'confirmed');

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress sx={{ color: '#e53935' }} />
      </Box>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4, mt: 8 }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
        <IconButton 
          onClick={() => navigate(-1)}
          sx={{ 
            color: '#e53935', 
            '&:hover': { backgroundColor: '#ffebee' },
            ml: -1
          }}
        >
          <ArrowBackIcon sx={{ fontSize: 28 }} />
        </IconButton>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 950, color: '#17212b', mb: 1 }}>
            My Bookings
          </Typography>
          <Typography sx={{ color: '#657483', fontSize: 16 }}>
            View your pending and confirmed session bookings
          </Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {bookings.length === 0 && classBookings.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center', border: '1px solid #e4eaf0' }}>
          <EventIcon sx={{ fontSize: 64, color: '#657483', mb: 2 }} />
          <Typography sx={{ color: '#657483', fontSize: 18 }}>
            No bookings yet. Start by finding a trainer!
          </Typography>
          <Button 
            onClick={() => navigate('/trainers')}
            variant="contained"
            sx={{ mt: 3, backgroundColor: '#e53935', '&:hover': { backgroundColor: '#b71c1c' } }}
          >
            Find Trainers
          </Button>
        </Card>
      ) : (
        <Box>
          {/* Pending Bookings */}
          {pendingBookings.length > 0 && (
            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#17212b', mb: 2 }}>
                Pending Bookings ({pendingBookings.length})
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {pendingBookings.map(booking => (
                  <Card 
                    key={booking._id}
                    sx={{ 
                      border: '1px solid #e4eaf0',
                      boxShadow: '0 8px 18px rgba(23, 33, 43, 0.05)',
                      '&:hover': { boxShadow: '0 12px 24px rgba(23, 33, 43, 0.1)' }
                    }}
                  >
                    <CardContent sx={{ p: 2.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <PersonIcon sx={{ color: '#e53935', fontSize: 28 }} />
                          <Box>
                            <Typography sx={{ fontWeight: 700, color: '#17212b', fontSize: 16 }}>
                              {booking.trainerUser?.name || 'Trainer'}
                            </Typography>
                            <Typography sx={{ color: '#657483', fontSize: 14 }}>
                              {booking.trainer?.specialties?.join(', ') || 'Fitness Trainer'}
                            </Typography>
                          </Box>
                        </Box>
                        <Chip label="Pending" color="warning" variant="outlined" />
                      </Box>
                      
                      {booking.proposedDate && booking.proposedTime && (
                        <Alert severity="info" sx={{ mb: 2, bgcolor: '#e3f2fd', borderColor: '#90caf9' }}>
                          <Typography sx={{ fontWeight: 600, mb: 1 }}>Trainer proposed a new time:</Typography>
                          <Typography sx={{ fontWeight: 500 }}>
                            📅 {new Date(booking.proposedDate).toLocaleDateString()} at {booking.proposedTime}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
                            <Button
                              size="small"
                              variant="contained"
                              startIcon={<CheckCircleIcon />}
                              onClick={() => handleAcceptProposal(booking._id)}
                              sx={{ backgroundColor: '#4caf50', '&:hover': { backgroundColor: '#388e3c' } }}
                            >
                              Accept
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<CloseIcon />}
                              onClick={() => handleRejectProposal(booking._id)}
                              sx={{ color: '#d32f2f', borderColor: '#d32f2f', '&:hover': { backgroundColor: '#ffebee' } }}
                            >
                              Reject
                            </Button>
                          </Box>
                        </Alert>
                      )}

                      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <EventIcon sx={{ color: '#657483', fontSize: 20 }} />
                          <Box>
                            <Typography sx={{ fontSize: 12, color: '#657483' }}>Date</Typography>
                            <Typography sx={{ fontWeight: 600, color: '#17212b' }}>
                              {new Date(booking.date).toLocaleDateString()}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTimeIcon sx={{ color: '#657483', fontSize: 20 }} />
                          <Box>
                            <Typography sx={{ fontSize: 12, color: '#657483' }}>Time</Typography>
                            <Typography sx={{ fontWeight: 600, color: '#17212b' }}>
                              {booking.time}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>

                      <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 2, borderTop: '1px solid #e4eaf0' }}>
                        <Typography sx={{ fontWeight: 700, color: '#17212b' }}>
                          ${booking.price}
                        </Typography>
                        <Button
                          onClick={() => handleCancelClick(booking)}
                          startIcon={<CancelIcon />}
                          sx={{ color: '#d32f2f', '&:hover': { backgroundColor: '#ffebee' } }}
                        >
                          Cancel
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            </Box>
          )}

          {/* Confirmed Bookings */}
          {confirmedBookings.length > 0 && (
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#17212b', mb: 2 }}>
                Confirmed Bookings ({confirmedBookings.length})
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {confirmedBookings.map(booking => (
                  <Card 
                    key={booking._id}
                    sx={{ 
                      border: '1px solid #e4eaf0',
                      boxShadow: '0 8px 18px rgba(23, 33, 43, 0.05)',
                      '&:hover': { boxShadow: '0 12px 24px rgba(23, 33, 43, 0.1)' }
                    }}
                  >
                    <CardContent sx={{ p: 2.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <PersonIcon sx={{ color: '#4caf50', fontSize: 28 }} />
                          <Box>
                            <Typography sx={{ fontWeight: 700, color: '#17212b', fontSize: 16 }}>
                              {booking.trainerUser?.name || 'Trainer'}
                            </Typography>
                            <Typography sx={{ color: '#657483', fontSize: 14 }}>
                              {booking.trainer?.specialties?.join(', ') || 'Fitness Trainer'}
                            </Typography>
                          </Box>
                        </Box>
                        <Chip label="Confirmed" color="success" variant="outlined" />
                      </Box>
                      
                      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <EventIcon sx={{ color: '#657483', fontSize: 20 }} />
                          <Box>
                            <Typography sx={{ fontSize: 12, color: '#657483' }}>Date</Typography>
                            <Typography sx={{ fontWeight: 600, color: '#17212b' }}>
                              {new Date(booking.date).toLocaleDateString()}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTimeIcon sx={{ color: '#657483', fontSize: 20 }} />
                          <Box>
                            <Typography sx={{ fontSize: 12, color: '#657483' }}>Time</Typography>
                            <Typography sx={{ fontWeight: 600, color: '#17212b' }}>
                              {booking.time}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>

                      <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 2, borderTop: '1px solid #e4eaf0' }}>
                        <Typography sx={{ fontWeight: 700, color: '#17212b' }}>
                          ${booking.price}
                        </Typography>
                        <Button
                          onClick={() => handleCancelClick(booking)}
                          startIcon={<CancelIcon />}
                          sx={{ color: '#d32f2f', '&:hover': { backgroundColor: '#ffebee' } }}
                        >
                          Cancel
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            </Box>
          )}
        </Box>
      )}

      {/* Booked Classes */}
      {classBookings.length > 0 && (
        <Box sx={{ mb: 4, mt: 6 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#17212b', mb: 2 }}>
            Booked Classes ({classBookings.length})
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {classBookings.map(classItem => (
              <Card 
                key={classItem._id}
                sx={{ 
                  border: '1px solid #e4eaf0',
                  boxShadow: '0 8px 18px rgba(23, 33, 43, 0.05)',
                  '&:hover': { boxShadow: '0 12px 24px rgba(23, 33, 43, 0.1)' }
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                      <PersonIcon sx={{ color: '#e53935', fontSize: 28 }} />
                      <Box sx={{ flex: 1 }}>
                        <Typography sx={{ fontWeight: 700, color: '#17212b', fontSize: 16 }}>
                          {classItem.title}
                        </Typography>
                        <Typography sx={{ color: '#657483', fontSize: 14 }}>
                          {classItem.category} • Trainer: {classItem.trainer?.name || 'Trainer'}
                        </Typography>
                      </Box>
                    </Box>
                    <Chip label="Booked" color="success" variant="outlined" />
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <EventIcon sx={{ color: '#657483', fontSize: 20 }} />
                      <Box>
                        <Typography sx={{ fontSize: 12, color: '#657483' }}>Date & Time</Typography>
                        <Typography sx={{ fontWeight: 600, color: '#17212b' }}>
                          {new Date(classItem.date).toLocaleDateString()} at {new Date(classItem.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LocationOnIcon sx={{ color: '#657483', fontSize: 20 }} />
                      <Box>
                        <Typography sx={{ fontSize: 12, color: '#657483' }}>Location</Typography>
                        <Typography sx={{ fontWeight: 600, color: '#17212b' }}>
                          {classItem.location || 'TBA'}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 2, borderTop: '1px solid #e4eaf0' }}>
                    <Typography sx={{ fontWeight: 700, color: '#17212b' }}>
                      ${classItem.price || 'Free'}
                    </Typography>
                    <Button
                      onClick={() => handleLeaveClassClick(classItem)}
                      startIcon={<CancelIcon />}
                      sx={{ color: '#d32f2f', '&:hover': { backgroundColor: '#ffebee' } }}
                    >
                      Leave Class
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      )}

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialog} onClose={() => setCancelDialog(false)}>
        <DialogTitle sx={{ fontWeight: 700, color: '#17212b' }}>Cancel Booking?</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: '#657483', mt: 2 }}>
            Are you sure you want to cancel this booking? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialog(false)} sx={{ color: '#657483' }}>
            Keep Booking
          </Button>
          <Button 
            onClick={handleCancelBooking}
            variant="contained"
            sx={{ backgroundColor: '#d32f2f', '&:hover': { backgroundColor: '#b71c1c' } }}
          >
            Cancel Booking
          </Button>
        </DialogActions>
      </Dialog>

      {/* Leave Class Confirmation Dialog */}
      <Dialog open={leaveClassDialog} onClose={() => setLeaveClassDialog(false)}>
        <DialogTitle sx={{ fontWeight: 700, color: '#17212b' }}>Leave Class?</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: '#657483', mt: 2 }}>
            Are you sure you want to leave {selectedClass?.title}? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLeaveClassDialog(false)} sx={{ color: '#657483' }}>
            Keep Booking
          </Button>
          <Button 
            onClick={handleLeaveClass}
            variant="contained"
            sx={{ backgroundColor: '#d32f2f', '&:hover': { backgroundColor: '#b71c1c' } }}
          >
            Leave Class
          </Button>
        </DialogActions>
      </Dialog>

      {/* Proposal Details Dialog */}
      <Dialog open={proposalDialog} onClose={() => setProposalDialog(false)}>
        <DialogTitle sx={{ fontWeight: 700, color: '#17212b' }}>Proposed Time Details</DialogTitle>
        <DialogContent>
          {selectedProposal && (
            <Box sx={{ mt: 2 }}>
              <Typography sx={{ fontWeight: 600, color: '#17212b', mb: 1 }}>
                Trainer: {selectedProposal.trainerUser?.name}
              </Typography>
              <Typography sx={{ color: '#657483', mb: 2 }}>
                Proposed: {new Date(selectedProposal.proposedDate).toLocaleDateString()} at {selectedProposal.proposedTime}
              </Typography>
              <Typography sx={{ color: '#657483', fontSize: 14 }}>
                Accept this new time to update your booking.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProposalDialog(false)} sx={{ color: '#657483' }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setNotification({ ...notification, open: false })}
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default MyBookings;
