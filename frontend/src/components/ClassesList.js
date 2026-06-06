import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  AppBar,
  Toolbar,
  Snackbar
} from '@mui/material';
import { AccessTime, LocationOn, Person, AttachMoney } from '@mui/icons-material';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';

const ClassesList = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ open: false, severity: 'success', message: '' });
  const navigate = useNavigate();

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/classes');
      setClasses(res.data);
    } catch (err) {
      console.error('Error fetching classes:', err);
    }
  };

  const handleJoinClass = async (classId) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/classes/${classId}/join`, {}, {
        headers: { 'x-auth-token': token }
      });
      await fetchClasses(); // Refresh the list
      setOpenDialog(false);
      setNotice({
        open: true,
        severity: 'success',
        message: `You're booked for ${selectedClass?.title || 'this class'}. You can view it in My Bookings.`,
      });
    } catch (err) {
      setNotice({
        open: true,
        severity: 'error',
        message: err.response?.data?.msg || 'We could not book this class. Please try again.',
      });
    }
    setLoading(false);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/trainers');
  };

  return (
    <Box sx={{ mb: 4 }}>
      <AppBar position="static" sx={{ mb: 4, backgroundColor: '#e53935' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, color: '#fff', fontWeight: 'bold' }}>Available Group Classes</Typography>
          <Button sx={{ color: '#fff' }} onClick={() => navigate('/client-dashboard')}>
            Back to Dashboard
          </Button>
          <Button sx={{ color: '#fff' }} onClick={handleLogout} startIcon={<LogoutIcon />}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg">
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography variant="h3" sx={{ fontWeight: 800, mb: 1, color: '#e53935' }}>
            Join a Group Class
          </Typography>
          <Typography variant="body1" sx={{ color: '#666', fontSize: '1.1rem' }}>
            Explore {classes.length} amazing fitness classes near you
          </Typography>
        </Box>

        {classes.length === 0 && (
          <Typography variant="h6" sx={{ textAlign: 'center', mt: 4, color: 'textSecondary' }}>
            No classes available at the moment
          </Typography>
        )}

        <Grid container spacing={3}>
          {classes.map((classItem) => (
            <Grid item xs={12} sm={6} md={4} key={classItem._id}>
              <Card sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.3s ease',
                border: '2px solid #f0f0f0',
                borderRadius: 3,
                overflow: 'hidden',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 24px rgba(229, 57, 53, 0.15)',
                  borderColor: '#e53935'
                }
              }}>
                {/* Class Image */}
                <Box sx={{
                  width: '100%',
                  height: 200,
                  backgroundColor: '#f0f0f0',
                  overflow: 'hidden',
                  position: 'relative'
                }}>
                  <Box
                    component="img"
                    src={classItem.classImage || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=500&h=300&fit=crop'}
                    alt={classItem.title}
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center',
                      transition: 'transform 0.3s ease',
                      '&:hover': {
                        transform: 'scale(1.08)'
                      }
                    }}
                  />
                </Box>

                {/* Header with Category */}
                <Box sx={{
                  background: 'linear-gradient(135deg, #e53935 0%, #c62828 100%)',
                  color: '#fff',
                  p: 2.5,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start'
                }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                      {classItem.title}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      by {classItem.trainer?.name || 'Trainer'}
                    </Typography>
                  </Box>
                  <Chip
                    label={classItem.category}
                    sx={{
                      backgroundColor: 'rgba(255,255,255,0.3)',
                      color: '#fff',
                      fontWeight: 'bold',
                      height: 28
                    }}
                  />
                </Box>

                {/* Content */}
                <CardContent sx={{ flexGrow: 1, pt: 2.5 }}>
                  {/* Date & Time */}
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5, color: '#e53935' }}>
                    <AccessTime sx={{ mr: 1, fontSize: 20 }} />
                    <Typography variant="body2">
                      <strong>{formatDate(classItem.date)}</strong>
                    </Typography>
                  </Box>

                  {/* Duration */}
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5, color: '#666' }}>
                    <Box sx={{ mr: 1, fontSize: 20 }}>⏱️</Box>
                    <Typography variant="body2">
                      {classItem.duration} minutes
                    </Typography>
                  </Box>

                  {/* Location */}
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5, color: '#666' }}>
                    <LocationOn sx={{ mr: 1, fontSize: 20 }} />
                    <Typography variant="body2">
                      {classItem.location}
                    </Typography>
                  </Box>

                  {/* Participants */}
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, color: '#666' }}>
                    <Person sx={{ mr: 1, fontSize: 20 }} />
                    <Typography variant="body2">
                      <strong>{classItem.currentParticipants}/{classItem.maxParticipants}</strong> participants
                    </Typography>
                  </Box>

                  {/* Price */}
                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    mb: 2.5,
                    backgroundColor: '#ffeaea',
                    p: 1.5,
                    borderRadius: 2,
                    color: '#e53935'
                  }}>
                    <AttachMoney sx={{ mr: 0.5, fontSize: 24, fontWeight: 'bold' }} />
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      {classItem.price}
                    </Typography>
                    <Typography variant="body2" sx={{ ml: 'auto' }}>
                      per person
                    </Typography>
                  </Box>

                  {/* Tags */}
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    <Chip
                      label={classItem.level}
                      size="small"
                      variant="outlined"
                      sx={{ borderColor: '#e53935', color: '#e53935', fontWeight: 'bold' }}
                    />
                    {classItem.equipment && (
                      <Chip
                        label={`🛠️ ${classItem.equipment}`}
                        size="small"
                        variant="outlined"
                        sx={{ borderColor: '#999', color: '#666' }}
                      />
                    )}
                  </Box>

                  {/* Description */}
                  <Typography variant="body2" sx={{ color: '#666', lineHeight: 1.5, mb: 1 }}>
                    {classItem.description}
                  </Typography>
                </CardContent>

                {/* Footer Button */}
                <CardActions sx={{ p: 2, borderTop: '1px solid #f0f0f0' }}>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => {
                      setSelectedClass(classItem);
                      setOpenDialog(true);
                    }}
                    fullWidth
                    sx={{
                      background: '#e53935',
                      color: '#fff',
                      fontWeight: 'bold',
                      '&:hover': {
                        background: '#c62828'
                      }
                    }}
                  >
                    View Details & Join
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Class Details Dialog */}
        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ background: '#e53935', color: '#fff', fontWeight: 'bold', fontSize: 18 }}>
            {selectedClass?.title}
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            {selectedClass && (
              <Box>
                <Box sx={{ mb: 2.5, pb: 2.5, borderBottom: '2px solid #e53935' }}>
                  <Typography variant="body2" sx={{ color: '#999', mb: 0.5 }}>Instructor</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#e53935' }}>
                    {selectedClass.trainer?.name}
                  </Typography>
                </Box>

                <Typography variant="body1" sx={{ mb: 2.5, lineHeight: 1.6 }}>
                  {selectedClass.description}
                </Typography>

                <Grid container spacing={2} sx={{ mb: 2.5 }}>
                  <Grid item xs={6}>
                    <Typography variant="body2" sx={{ color: '#999', mb: 0.5 }}>Category</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{selectedClass.category}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" sx={{ color: '#999', mb: 0.5 }}>Level</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{selectedClass.level}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" sx={{ color: '#999', mb: 0.5 }}>Date & Time</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{formatDate(selectedClass.date)}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" sx={{ color: '#999', mb: 0.5 }}>Duration</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{selectedClass.duration} min</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" sx={{ color: '#999', mb: 0.5 }}>Location</Typography>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{selectedClass.location}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" sx={{ color: '#999', mb: 0.5 }}>Price</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#e53935' }}>${selectedClass.price}</Typography>
                  </Grid>
                </Grid>

                <Box sx={{ backgroundColor: '#f0f0f0', p: 1.5, borderRadius: 1, mb: 2 }}>
                  <Typography variant="body2">
                    <strong>Participants:</strong> {selectedClass.currentParticipants}/{selectedClass.maxParticipants}
                  </Typography>
                </Box>

                {selectedClass.equipment && (
                  <Box sx={{ backgroundColor: '#ffeaea', p: 1.5, borderRadius: 1, mb: 2 }}>
                    <Typography variant="body2">
                      <strong>Equipment needed:</strong> {selectedClass.equipment}
                    </Typography>
                  </Box>
                )}

                {selectedClass.currentParticipants >= selectedClass.maxParticipants && (
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    This class is full! You can join the waitlist.
                  </Alert>
                )}
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2, borderTop: '1px solid #f0f0f0' }}>
            <Button onClick={() => setOpenDialog(false)} sx={{ color: '#666' }}>Close</Button>
            {selectedClass && selectedClass.currentParticipants < selectedClass.maxParticipants && (
              <Button
                onClick={() => handleJoinClass(selectedClass._id)}
                variant="contained"
                disabled={loading}
                sx={{
                  background: '#e53935',
                  color: '#fff',
                  '&:hover': { background: '#c62828' }
                }}
              >
                {loading ? 'Joining...' : 'Join Class'}
              </Button>
            )}
          </DialogActions>
        </Dialog>
        <Snackbar
          open={notice.open}
          autoHideDuration={4500}
          onClose={() => setNotice((prev) => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <Alert
            severity={notice.severity}
            onClose={() => setNotice((prev) => ({ ...prev, open: false }))}
            sx={{ width: '100%', boxShadow: '0 12px 30px rgba(23, 33, 43, 0.16)' }}
          >
            {notice.message}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
};

export default ClassesList;
