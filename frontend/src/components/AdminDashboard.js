import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  AppBar,
  Toolbar,
  Button,
  Card,
  CardContent,
  CardMedia,
  Grid,
  Tab,
  Tabs,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Chip,
  Stack,
  IconButton
} from '@mui/material';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from './AuthContext';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    // Check if user is admin
    if (!user?.isAdmin) {
      navigate('/');
      return;
    }

    fetchPendingTrainers();
  }, [user, navigate]);

  const fetchPendingTrainers = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      
      if (!token) {
        setError('No authentication token found. Please log in again.');
        return;
      }

      console.log('Fetching pending trainers with token:', token.substring(0, 20) + '...');
      console.log('User isAdmin:', user?.isAdmin);
      
      const response = await axios.get('http://localhost:5000/api/admin/pending-trainers', {
        headers: { 'x-auth-token': token }
      });
      console.log('Response:', response.data);
      setTrainers(response.data);
    } catch (err) {
      console.error('Error fetching trainers:', err.response?.data || err.message);
      setError(err.response?.data?.msg || err.message || 'Error fetching trainers');
    } finally {
      setLoading(false);
    }
  };

  const handleViewTrainer = (trainer) => {
    setSelectedTrainer(trainer);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedTrainer(null);
  };

  const handleApproveTrainer = async (trainerId) => {
    try {
      setSuccessMessage('');
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:5000/api/admin/trainers/${trainerId}/approve`,
        {},
        { headers: { 'x-auth-token': token } }
      );
      setSuccessMessage('Trainer approved successfully!');
      handleCloseDialog();
      fetchPendingTrainers();
    } catch (err) {
      setError(err.response?.data?.msg || 'Error approving trainer');
    }
  };

  const handleRejectTrainer = async (trainerId) => {
    try {
      setSuccessMessage('');
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:5000/api/admin/trainers/${trainerId}/reject`,
        { reason: 'Admin review rejected this application' },
        { headers: { 'x-auth-token': token } }
      );
      setSuccessMessage('Trainer rejected successfully!');
      handleCloseDialog();
      fetchPendingTrainers();
    } catch (err) {
      setError(err.response?.data?.msg || 'Error rejecting trainer');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pendingTrainers = trainers.filter(t => t.status === 'pending');
  const approvedTrainers = trainers.filter(t => t.status === 'approved');
  const rejectedTrainers = trainers.filter(t => t.status === 'rejected');

  const renderTrainersList = (trainersList) => {
    if (trainersList.length === 0) {
      return (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography color="textSecondary">No trainers to display</Typography>
        </Box>
      );
    }

    return (
      <Grid container spacing={3}>
        {trainersList.map((trainer) => (
          <Grid item xs={12} sm={6} md={4} key={trainer._id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              {(trainer.profilePicture || trainer.user?.profilePicture) && (
                <CardMedia
                  component="img"
                  height="200"
                  image={trainer.profilePicture || trainer.user?.profilePicture}
                  alt={trainer.user?.name}
                />
              )}
              <CardContent sx={{ flexGrow: 1 }}>
                <Typography gutterBottom variant="h6" component="div">
                  {trainer.user?.name}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  {trainer.user?.email}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Phone: {trainer.user?.phone || 'N/A'}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Experience:</strong> {trainer.experience} years
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Price per Session:</strong> ${trainer.pricePerSession}
                </Typography>
                {trainer.certificates && trainer.certificates.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Certificates:
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                      {trainer.certificates.map((cert, idx) => (
                        <Chip key={idx} label={cert} size="small" color="primary" variant="outlined" />
                      ))}
                    </Stack>
                  </Box>
                )}
                {trainer.specialties && trainer.specialties.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Specialties:
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                      {trainer.specialties.map((spec, idx) => (
                        <Chip key={idx} label={spec} size="small" variant="outlined" />
                      ))}
                    </Stack>
                  </Box>
                )}
                {trainer.status === 'pending' && (
                  <Box sx={{ mt: 3, display: 'flex', gap: 1 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      size="small"
                      startIcon={<CheckCircleIcon />}
                      onClick={() => handleApproveTrainer(trainer._id)}
                    >
                      Approve
                    </Button>
                    <Button
                      fullWidth
                      variant="contained"
                      color="error"
                      size="small"
                      startIcon={<CancelIcon />}
                      onClick={() => handleRejectTrainer(trainer._id)}
                    >
                      Reject
                    </Button>
                  </Box>
                )}
                <Button
                  fullWidth
                  variant="outlined"
                  size="small"
                  startIcon={<VisibilityIcon />}
                  onClick={() => handleViewTrainer(trainer)}
                  sx={{ mt: 2 }}
                >
                  View Details
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  };

  return (
    <>
      <AppBar position="static" sx={{ backgroundColor: '#e53935', color: '#fff' }}>
        <Toolbar>
          <FitnessCenterIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            LetsTrain - Admin Dashboard
          </Typography>
          <IconButton color="inherit" onClick={handleLogout} title="Logout">
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {error && (
          <Alert 
            severity="error" 
            sx={{ mb: 2 }} 
            onClose={() => setError('')}
            action={
              <Button size="small" onClick={fetchPendingTrainers} sx={{ color: '#d32f2f' }}>
                Retry
              </Button>
            }
          >
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{error}</Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 1, opacity: 0.8 }}>
                Make sure: 1) You're logged in as admin, 2) Database has been seeded, 3) Backend is running
              </Typography>
            </Box>
          </Alert>
        )}
        {successMessage && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage('')}>
            {successMessage}
          </Alert>
        )}

        <Paper sx={{ mb: 3 }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
              <Tab label={`Pending Trainers (${pendingTrainers.length})`} />
              <Tab label={`Approved Trainers (${approvedTrainers.length})`} />
              <Tab label={`Rejected Trainers (${rejectedTrainers.length})`} />
            </Tabs>
          </Box>

          <Box sx={{ p: 3 }}>
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                {tabValue === 0 && renderTrainersList(pendingTrainers)}
                {tabValue === 1 && renderTrainersList(approvedTrainers)}
                {tabValue === 2 && renderTrainersList(rejectedTrainers)}
              </>
            )}
          </Box>
        </Paper>
      </Container>

      {/* Trainer Details Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        {selectedTrainer && (
          <>
            <DialogTitle>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">{selectedTrainer.user?.name}</Typography>
                <Chip
                  label={selectedTrainer.status.toUpperCase()}
                  color={
                    selectedTrainer.status === 'approved'
                      ? 'success'
                      : selectedTrainer.status === 'rejected'
                      ? 'error'
                      : 'default'
                  }
                  variant="outlined"
                />
              </Box>
            </DialogTitle>
            <DialogContent dividers>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" color="textSecondary">Email:</Typography>
                <Typography>{selectedTrainer.user?.email}</Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" color="textSecondary">Phone:</Typography>
                <Typography>{selectedTrainer.user?.phone || 'N/A'}</Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" color="textSecondary">Location:</Typography>
                <Typography>{selectedTrainer.user?.location || 'N/A'}</Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" color="textSecondary">Bio:</Typography>
                <Typography>{selectedTrainer.bio || 'No bio provided'}</Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" color="textSecondary">Experience:</Typography>
                <Typography>{selectedTrainer.experience} years</Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" color="textSecondary">Price per Session:</Typography>
                <Typography>${selectedTrainer.pricePerSession}</Typography>
              </Box>
              {selectedTrainer.certificates && selectedTrainer.certificates.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
                    Certificates:
                  </Typography>
                  <Stack spacing={1}>
                    {selectedTrainer.certificates.map((cert, idx) => (
                      <Chip key={idx} label={cert} color="primary" variant="outlined" />
                    ))}
                  </Stack>
                </Box>
              )}
              {selectedTrainer.portfolio && selectedTrainer.portfolio.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
                    Portfolio:
                  </Typography>
                  <Stack spacing={1}>
                    {selectedTrainer.portfolio.map((url, idx) => (
                      <Button
                        key={idx}
                        variant="outlined"
                        size="small"
                        onClick={() => window.open(url, '_blank')}
                      >
                        View Portfolio Item {idx + 1}
                      </Button>
                    ))}
                  </Stack>
                </Box>
              )}
            </DialogContent>
            {selectedTrainer.status === 'pending' && (
              <DialogActions>
                <Button onClick={handleCloseDialog}>Close</Button>
                <Button
                  onClick={() => handleRejectTrainer(selectedTrainer._id)}
                  color="error"
                  variant="contained"
                >
                  Reject
                </Button>
                <Button
                  onClick={() => handleApproveTrainer(selectedTrainer._id)}
                  color="success"
                  variant="contained"
                >
                  Approve
                </Button>
              </DialogActions>
            )}
            {selectedTrainer.status !== 'pending' && (
              <DialogActions>
                <Button onClick={handleCloseDialog}>Close</Button>
              </DialogActions>
            )}
          </>
        )}
      </Dialog>
    </>
  );
};

export default AdminDashboard;
