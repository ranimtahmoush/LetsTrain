import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  AppBar,
  Toolbar,
  List,
  ListItem,
  ListItemText,
  Chip,
  ButtonBase,
  Alert,
  Snackbar
} from '@mui/material';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import LogoutIcon from '@mui/icons-material/Logout';
import MessageIcon from '@mui/icons-material/Message';
import Avatar from '@mui/material/Avatar';
import TrainerIcon from '@mui/icons-material/Person';
import ClassesIcon from '@mui/icons-material/Groups';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TargetIcon from '@mui/icons-material/Flag';

const ClientDashboard = () => {
  const [goals, setGoals] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [chats, setChats] = useState([]);
  const [chatMessages, setChatMessages] = useState({});
  const [workoutCount, setWorkoutCount] = useState(0);
  const [metricsCount, setMetricsCount] = useState(0);
  const [photosCount, setPhotosCount] = useState(0);
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', weightLoss: '', duration: '', sessionsPerWeek: '' });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();
  
  const suggestedGoals = [
    'Weight Loss',
    'Strength Gaining',
    'Better Shape',
    'Muscle Building',
    'Endurance',
    'Flexibility',
    'Core Strength',
    'Cardio Fitness'
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'x-auth-token': token };

        const [goalsRes, bookingsRes, workoutRes, metricsRes, photosRes, userRes, chatsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/clients/goals', { headers }),
          axios.get('http://localhost:5000/api/bookings', { headers }),
          axios.get('http://localhost:5000/api/progress/workout-logs', { headers }),
          axios.get('http://localhost:5000/api/progress/fitness-metrics', { headers }),
          axios.get('http://localhost:5000/api/progress/progress-photos', { headers }),
          axios.get('http://localhost:5000/api/auth/me', { headers }),
          axios.get('http://localhost:5000/api/chats', { headers })
            .catch(err => ({ data: [] }))
        ]);

        setGoals(goalsRes.data);
        setBookings(bookingsRes.data);
        setWorkoutCount(workoutRes.data.length);
        setMetricsCount(metricsRes.data.length);
        setPhotosCount(photosRes.data.length);
        setUser(userRes.data);
        setChats(chatsRes.data || []);

        // Fetch last message for each chat
        if (chatsRes.data && chatsRes.data.length > 0) {
          const messagesMap = {};
          for (const chat of chatsRes.data) {
            try {
              const messagesRes = await axios.get(
                `http://localhost:5000/api/chats/${chat._id}/messages`,
                { headers }
              );
              const messages = messagesRes.data;
              if (messages.length > 0) {
                messagesMap[chat._id] = messages[messages.length - 1];
              }
            } catch (err) {
              console.log('Could not fetch messages for chat', chat._id);
            }
          }
          setChatMessages(messagesMap);
        }
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };
    fetchData();
  }, []);

  const onChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const selectGoalSuggestion = (goal) => {
    setForm({ ...form, title: goal });
  };

  const onSubmit = async e => {
    e.preventDefault();
    
    if (!form.title.trim()) {
      setErrorMessage('Please enter a goal title');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        setErrorMessage('Session expired. Please login again.');
        navigate('/login');
        return;
      }

      const newGoal = await axios.post('http://localhost:5000/api/clients/goals', form, {
        headers: { 'x-auth-token': token }
      });
      
      // Add the new goal to the list immediately
      setGoals([...goals, newGoal.data]);
      
      // Reset form
      setForm({ title: '', description: '', weightLoss: '', duration: '', sessionsPerWeek: '' });
      
      // Show success message
      setSuccessMessage(`Goal "${newGoal.data.title}" created successfully!`);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Error posting goal:', err);
      setErrorMessage(err.response?.data?.msg || 'Failed to create goal. Please try again.');
      setTimeout(() => setErrorMessage(''), 4000);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/trainers');
  };

  const formatDate = (date) => {
    const now = new Date();
    const msgDate = new Date(date);
    const diff = now - msgDate;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return msgDate.toLocaleDateString();
  };

  const openChat = (chatId) => {
    navigate(`/messages/${chatId}`);
  };

  return (
    <Box sx={{ mb: 4, minHeight: '100vh', backgroundColor: '#fafafa' }}>
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #e53935 0%, #d32f2f 100%)',
        boxShadow: '0 4px 20px rgba(229, 57, 53, 0.3)',
        mb: 0
      }}>
        <Toolbar sx={{ py: 2 }}>
          <FitnessCenterIcon sx={{ fontSize: 32, mr: 1.5 }} />
          <Typography variant="h5" sx={{ flexGrow: 1, fontWeight: 'bold', letterSpacing: 0.5 }}>
            Client Dashboard
          </Typography>
          <Button 
            color="inherit" 
            onClick={handleLogout} 
            startIcon={<LogoutIcon />}
            sx={{ 
              fontWeight: 'bold',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.15)' }
            }}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      {/* Navigation Cards */}
      <Box sx={{ 
        background: 'linear-gradient(135deg, #fff5f5 0%, #fff 100%)',
        py: 3,
        mb: 3,
        borderBottom: '2px solid #ffcccc'
      }}>
        <Container maxWidth="lg">
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <ButtonBase
                component={Box}
                onClick={() => navigate('/classes')}
                sx={{ 
                  width: '100%',
                  textAlign: 'center'
                }}
              >
                <Paper
                  elevation={0}
                  sx={{
                    width: '100%',
                    py: 2.5,
                    px: 2,
                    backgroundColor: '#fff',
                    border: '2px solid #ffcccc',
                    borderRadius: 3,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      borderColor: '#e53935',
                      backgroundColor: '#fff0f0',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)'
                    }
                  }}
                >
                  <ClassesIcon sx={{ fontSize: 32, color: '#e53935', mb: 1 }} />
                  <Typography sx={{ fontWeight: 'bold', color: '#333', fontSize: 15 }}>
                    Group Classes
                  </Typography>
                </Paper>
              </ButtonBase>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <ButtonBase
                component={Box}
                onClick={() => navigate('/trainers')}
                sx={{ 
                  width: '100%',
                  textAlign: 'center'
                }}
              >
                <Paper
                  elevation={0}
                  sx={{
                    width: '100%',
                    py: 2.5,
                    px: 2,
                    backgroundColor: '#fff',
                    border: '2px solid #ffcccc',
                    borderRadius: 3,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      borderColor: '#e53935',
                      backgroundColor: '#fff0f0',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)'
                    }
                  }}
                >
                  <TrainerIcon sx={{ fontSize: 32, color: '#e53935', mb: 1 }} />
                  <Typography sx={{ fontWeight: 'bold', color: '#333', fontSize: 15 }}>
                    Find Trainers
                  </Typography>
                </Paper>
              </ButtonBase>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <ButtonBase
                component={Box}
                onClick={() => navigate('/fitness-tracker')}
                sx={{ 
                  width: '100%',
                  textAlign: 'center'
                }}
              >
                <Paper
                  elevation={0}
                  sx={{
                    width: '100%',
                    py: 2.5,
                    px: 2,
                    backgroundColor: '#fff',
                    border: '2px solid #ffcccc',
                    borderRadius: 3,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      borderColor: '#e53935',
                      backgroundColor: '#fff0f0',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)'
                    }
                  }}
                >
                  <TrendingUpIcon sx={{ fontSize: 32, color: '#e53935', mb: 1 }} />
                  <Typography sx={{ fontWeight: 'bold', color: '#333', fontSize: 15 }}>
                    Fitness Tracker
                  </Typography>
                </Paper>
              </ButtonBase>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <ButtonBase
                component={Box}
                onClick={() => navigate('/chats')}
                sx={{ 
                  width: '100%',
                  textAlign: 'center'
                }}
              >
                <Paper
                  elevation={0}
                  sx={{
                    width: '100%',
                    py: 2.5,
                    px: 2,
                    backgroundColor: '#fff',
                    border: '2px solid #ffcccc',
                    borderRadius: 3,
                    cursor: 'pointer',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      borderColor: '#e53935',
                      backgroundColor: '#fff0f0',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)'
                    }
                  }}
                >
                  <MessageIcon sx={{ fontSize: 32, color: '#e53935', mb: 1 }} />
                  <Typography sx={{ fontWeight: 'bold', color: '#333', fontSize: 15 }}>
                    Messages
                  </Typography>
                </Paper>
              </ButtonBase>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="lg">
        {/* Stats Overview */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ 
              textAlign: 'center',
              background: 'linear-gradient(135deg, #fff5f5 0%, #fff 100%)',
              border: '2px solid #ffcccc',
              borderRadius: 2,
              transition: 'all 0.3s ease',
              '&:hover': {
                borderColor: '#e53935',
                boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)',
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent>
                <FitnessCenterIcon sx={{ fontSize: 36, color: '#e53935', mb: 1 }} />
                <Typography color="textSecondary" gutterBottom sx={{ fontSize: 13 }}>Total Workouts</Typography>
                <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#e53935' }}>{workoutCount}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ 
              textAlign: 'center',
              background: 'linear-gradient(135deg, #fff5f5 0%, #fff 100%)',
              border: '2px solid #ffcccc',
              borderRadius: 2,
              transition: 'all 0.3s ease',
              '&:hover': {
                borderColor: '#e53935',
                boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)',
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent>
                <TrendingUpIcon sx={{ fontSize: 36, color: '#e53935', mb: 1 }} />
                <Typography color="textSecondary" gutterBottom sx={{ fontSize: 13 }}>Metrics Logged</Typography>
                <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#e53935' }}>{metricsCount}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ 
              textAlign: 'center',
              background: 'linear-gradient(135deg, #fff5f5 0%, #fff 100%)',
              border: '2px solid #ffcccc',
              borderRadius: 2,
              transition: 'all 0.3s ease',
              '&:hover': {
                borderColor: '#e53935',
                boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)',
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent>
                <TargetIcon sx={{ fontSize: 36, color: '#e53935', mb: 1 }} />
                <Typography color="textSecondary" gutterBottom sx={{ fontSize: 13 }}>Active Goals</Typography>
                <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#e53935' }}>{goals.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ 
              textAlign: 'center',
              background: 'linear-gradient(135deg, #fff5f5 0%, #fff 100%)',
              border: '2px solid #ffcccc',
              borderRadius: 2,
              transition: 'all 0.3s ease',
              '&:hover': {
                borderColor: '#e53935',
                boxShadow: '0 8px 24px rgba(229, 57, 53, 0.15)',
                transform: 'translateY(-4px)'
              }
            }}>
              <CardContent>
                <TrainerIcon sx={{ fontSize: 36, color: '#e53935', mb: 1 }} />
                <Typography color="textSecondary" gutterBottom sx={{ fontSize: 13 }}>Trainer Sessions</Typography>
                <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#e53935' }}>{bookings.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Goals and Bookings Section */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ 
              p: 3,
              background: '#fff',
              border: '2px solid #ffcccc',
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(229, 57, 53, 0.08)'
            }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', color: '#e53935', display: 'flex', alignItems: 'center', gap: 1 }}>
                <TargetIcon /> Set New Goal
              </Typography>
              <Typography variant="body2" sx={{ mb: 2, color: '#666' }}>Suggested Goals:</Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
                {suggestedGoals.map(goal => (
                  <Chip
                    key={goal}
                    label={goal}
                    onClick={() => selectGoalSuggestion(goal)}
                    variant={form.title === goal ? 'filled' : 'outlined'}
                    sx={{
                      backgroundColor: form.title === goal ? '#e53935' : '#fff',
                      color: form.title === goal ? '#fff' : '#333',
                      borderColor: form.title === goal ? '#e53935' : '#ffcccc',
                      fontWeight: 'bold',
                      '&:hover': {
                        borderColor: '#e53935',
                        backgroundColor: form.title === goal ? '#d32f2f' : '#fff0f0'
                      }
                    }}
                  />
                ))}
              </Box>
              <form onSubmit={onSubmit}>
                <TextField
                  fullWidth
                  name="title"
                  placeholder="Goal Title (or select above)"
                  onChange={onChange}
                  value={form.title}
                  required
                  sx={{ 
                    mb: 2,
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#e53935' },
                      '&.Mui-focused fieldset': { borderColor: '#e53935' }
                    }
                  }}
                />
                <TextField
                  fullWidth
                  name="description"
                  placeholder="Description"
                  onChange={onChange}
                  value={form.description}
                  multiline
                  rows={3}
                  sx={{ 
                    mb: 2,
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#e53935' },
                      '&.Mui-focused fieldset': { borderColor: '#e53935' }
                    }
                  }}
                />
                <TextField
                  fullWidth
                  name="weightLoss"
                  type="number"
                  placeholder="Weight Loss Goal (kg)"
                  onChange={onChange}
                  value={form.weightLoss}
                  sx={{ 
                    mb: 2,
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#e53935' },
                      '&.Mui-focused fieldset': { borderColor: '#e53935' }
                    }
                  }}
                />
                <TextField
                  fullWidth
                  name="duration"
                  type="number"
                  placeholder="Duration (weeks)"
                  onChange={onChange}
                  value={form.duration}
                  sx={{ 
                    mb: 2,
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#e53935' },
                      '&.Mui-focused fieldset': { borderColor: '#e53935' }
                    }
                  }}
                />
                <TextField
                  fullWidth
                  name="sessionsPerWeek"
                  type="number"
                  placeholder="Sessions per week"
                  onChange={onChange}
                  value={form.sessionsPerWeek}
                  sx={{ 
                    mb: 2,
                    '& .MuiOutlinedInput-root': {
                      '&:hover fieldset': { borderColor: '#e53935' },
                      '&.Mui-focused fieldset': { borderColor: '#e53935' }
                    }
                  }}
                />
                <Button type="submit" variant="contained" fullWidth sx={{ 
                  backgroundColor: '#e53935',
                  fontWeight: 'bold',
                  py: 1.2,
                  borderRadius: 1.5,
                  '&:hover': { backgroundColor: '#d32f2f' }
                }}>
                  Set Goal
                </Button>
              </form>
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ 
              p: 3,
              background: '#fff',
              border: '2px solid #ffcccc',
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(229, 57, 53, 0.08)'
            }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', color: '#e53935', display: 'flex', alignItems: 'center', gap: 1 }}>
                <TargetIcon /> Your Goals
              </Typography>
              <List>
                {goals.length > 0 ? (
                  goals.map(goal => (
                    <ListItem key={goal._id} sx={{ py: 1 }}>
                      <ListItemText
                        primary={goal.title}
                        secondary={`${goal.description} - Duration: ${goal.duration} weeks`}
                        primaryTypographyProps={{ sx: { fontWeight: 'bold', color: '#333' } }}
                      />
                    </ListItem>
                  ))
                ) : (
                  <Typography color="textSecondary">No goals set yet</Typography>
                )}
              </List>
            </Paper>
          </Grid>
        </Grid>

        {/* Bookings Section */}
        <Paper sx={{ 
          p: 3,
          background: '#fff',
          border: '2px solid #ffcccc',
          borderRadius: 2,
          boxShadow: '0 4px 12px rgba(229, 57, 53, 0.08)',
          mb: 3
        }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', color: '#e53935', display: 'flex', alignItems: 'center', gap: 1 }}>
            <TrainerIcon /> Your Bookings
          </Typography>
          <List>
            {bookings.length > 0 ? (
              bookings.map(booking => (
                <ListItem key={booking._id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid #eee' }}>
                  <ListItemText
                    primary={`Trainer: ${booking.trainer?.user?.name || 'Unknown'}`}
                    secondary={`Status: ${booking.status}`}
                    primaryTypographyProps={{ sx: { fontWeight: 'bold' } }}
                  />
                  <Button
                    size="small"
                    variant="outlined"
                    component={Link}
                    to={`/messages/${booking._id}`}
                    sx={{ borderColor: '#e53935', color: '#e53935', '&:hover': { backgroundColor: '#fff0f0' } }}
                  >
                    Chat
                  </Button>
                </ListItem>
              ))
            ) : (
              <Typography color="textSecondary">No bookings yet</Typography>
            )}
          </List>
        </Paper>

        {/* Messages Section */}
        <Paper sx={{ 
          p: 3,
          background: '#fff',
          border: '2px solid #ffcccc',
          borderRadius: 2,
          boxShadow: '0 4px 12px rgba(229, 57, 53, 0.08)',
          mb: 3
        }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', color: '#e53935', display: 'flex', alignItems: 'center', gap: 1 }}>
            <MessageIcon /> Messages from Trainers
          </Typography>
          <List>
            {chats.length > 0 ? (
              chats.map(chat => (
                <ListItem
                  key={chat._id}
                  onClick={() => navigate('/chats')}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    py: 2,
                    px: 2,
                    borderBottom: '1px solid #eee',
                    '&:last-child': { borderBottom: 'none' },
                    cursor: 'pointer',
                    '&:hover': { backgroundColor: '#fff0f0', borderLeft: '4px solid #e53935' },
                    transition: 'all 0.2s'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, minWidth: 0 }}>
                    <Avatar sx={{ width: 40, height: 40, backgroundColor: '#e53935' }}>
                      {chat.trainer?.name?.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                        {chat.trainer?.name || 'Unknown Trainer'}
                      </Typography>
                      <Typography 
                        variant="body2" 
                        color="textSecondary"
                        sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      >
                        {chatMessages[chat._id] 
                          ? `${chatMessages[chat._id].sender?.name}: ${chatMessages[chat._id].message?.substring(0, 40)}${chatMessages[chat._id].message?.length > 40 ? '...' : ''}`
                          : 'No messages yet'
                        }
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={formatDate(chatMessages[chat._id]?.createdAt || chat.createdAt)}
                    size="small"
                    sx={{ 
                      backgroundColor: '#ffe4e1',
                      color: '#e53935',
                      fontWeight: 'bold',
                      border: '1px solid #ffcccc'
                    }}
                  />
                </ListItem>
              ))
            ) : (
              <Typography color="textSecondary" sx={{ py: 2 }}>
                No messages yet. Message trainers when you're interested in booking sessions.
              </Typography>
            )}
          </List>
        </Paper>

        {/* Profile Section */}
        <Paper sx={{ 
          p: 3,
          background: 'linear-gradient(135deg, #fff5f5 0%, #fff 100%)',
          border: '2px solid #ffcccc',
          borderRadius: 2,
          boxShadow: '0 4px 12px rgba(229, 57, 53, 0.08)'
        }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold', color: '#e53935', display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ backgroundColor: '#e53935', width: 32, height: 32, fontSize: 16 }}>
              {user?.name?.charAt(0).toUpperCase()}
            </Avatar>
            My Profile
          </Typography>
          {user && (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body1"><strong>Journey Started:</strong> {Math.floor((new Date() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24))} days ago</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body1"><strong>Coaches Worked With:</strong> {new Set(bookings.map(b => b.trainer?._id)).size}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body1"><strong>Sessions Booked:</strong> {bookings.length}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body1"><strong>Total Workouts Logged:</strong> {workoutCount}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body1"><strong>Progress Photos:</strong> {photosCount}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body1"><strong>Fitness Metrics Logged:</strong> {metricsCount}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="body1"><strong>Progress Achieved:</strong> {workoutCount > 0 ? `${workoutCount} workouts completed` : 'Start your fitness journey!'}</Typography>
              </Grid>
            </Grid>
          )}
        </Paper>
      </Container>

      {/* Success and Error Snackbars */}
      <Snackbar
        open={!!successMessage}
        autoHideDuration={4000}
        onClose={() => setSuccessMessage('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={() => setSuccessMessage('')} severity="success" sx={{ backgroundColor: '#4caf50', color: '#fff' }}>
          {successMessage}
        </Alert>
      </Snackbar>

      <Snackbar
        open={!!errorMessage}
        autoHideDuration={4000}
        onClose={() => setErrorMessage('')}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={() => setErrorMessage('')} severity="error" sx={{ backgroundColor: '#e53935', color: '#fff' }}>
          {errorMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ClientDashboard;