import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Container,
  Typography,
  TextField,
  Button,
  Paper,
  Box,
  AppBar,
  Toolbar,
  InputAdornment,
  IconButton,
  FormControlLabel,
  Checkbox,
  Divider,
  Stack,
} from '@mui/material';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import GoogleIcon from '@mui/icons-material/Google';
import { useAuth } from './AuthContext';

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [verificationInfo, setVerificationInfo] = useState('');
  const [resendingVerification, setResendingVerification] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const location = useLocation();

  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const verified = params.get('verified');
    const verifyPending = params.get('verifyPending');
    const reset = params.get('reset');
    if (reset === '1') {
      setVerificationInfo('Password reset successful. You can sign in now.');
    } else if (verified === '1') {
      setVerificationInfo('Your email has been verified. You can sign in now.');
    } else if (verified === '0') {
      setVerificationInfo('Verification link is invalid or expired. Please request a new one.');
    } else if (verifyPending === '1') {
      setVerificationInfo('Registration successful. Please check your email and verify your account before logging in.');
    }
  }, [location.search]);

  const validateEmail = (email) => {
    if (!email) {
      setEmailError('Email is required');
      return false;
    }
    if (!emailRegex.test(email)) {
      setEmailError('Please enter a valid email');
      return false;
    }
    setEmailError('');
    return true;
  };

  const onChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
    if (e.target.name === 'email') {
      setEmailError('');
    }
  };

  const onEmailBlur = e => {
    validateEmail(e.target.value);
  };

  const onSubmit = async e => {
    e.preventDefault();
    setError('');
    
    // Validate email before submission
    if (!validateEmail(form.email)) {
      return;
    }

    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', {
        ...form,
        role: 'client',
      });
      login(res.data.token);
      
      // Decode token to get user info
      try {
        const decoded = JSON.parse(atob(res.data.token.split('.')[1]));
        const isAdmin = decoded.user.isAdmin;
        
        // Redirect admin users to admin dashboard
        if (isAdmin) {
          navigate('/admin', { replace: true });
          return;
        }
      } catch (err) {
        console.error('Error decoding token:', err);
      }
      
      // Check for returnUrl in query params
      const params = new URLSearchParams(location.search);
      const returnUrl = params.get('returnUrl');
      if (returnUrl) {
        navigate(returnUrl, { replace: true });
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.msg || 'Login failed');
    }
  };

  const resendVerification = async () => {
    if (!validateEmail(form.email)) return;
    try {
      setResendingVerification(true);
      setError('');
      const res = await axios.post('http://localhost:5000/api/auth/resend-verification', { email: form.email });
      setVerificationInfo(res.data?.msg || 'Verification email sent.');
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not resend verification email.');
    } finally {
      setResendingVerification(false);
    }
  };

  return (
    <>
      <AppBar position="static" sx={{ backgroundColor: '#e53935', color: '#fff' }}>
        <Toolbar>
          <FitnessCenterIcon sx={{ mr: 2, color: '#fff' }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, color: '#fff', fontWeight: 'bold' }}>
            LetsTrain
          </Typography>
        </Toolbar>
      </AppBar>
      <Box
        sx={{
          minHeight: 'calc(100vh - 64px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          py: 4,
          background: 'linear-gradient(150deg, #fff5f5 0%, #ffffff 45%, #ffe9e9 100%)',
        }}
      >
        <Container component="main" maxWidth="sm">
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, sm: 5 },
              borderRadius: '12px',
              boxShadow: '0 14px 34px rgba(229, 57, 53, 0.15)',
              border: '1px solid rgba(229, 57, 53, 0.08)',
            }}
          >
            <Typography component="h1" variant="h4" align="center" sx={{ fontWeight: 700, color: '#d32f2f' }}>
              Sign In
            </Typography>
            <Typography align="center" sx={{ mt: 1.25, color: '#7a4a4a', fontSize: '0.96rem' }}>
              Welcome back! Continue your fitness journey with LetsTrain.
            </Typography>

            {error && (
              <Box sx={{ mt: 2, p: 1.5, backgroundColor: '#ffebee', borderRadius: '8px', border: '1px solid #ef5350' }}>
                <Typography sx={{ color: '#c62828', fontSize: '0.9rem', fontWeight: 500 }}>
                  {error}
                </Typography>
              </Box>
            )}
            {verificationInfo && (
              <Box sx={{ mt: 2, p: 1.5, backgroundColor: '#e8f5e9', borderRadius: '8px', border: '1px solid #81c784' }}>
                <Typography sx={{ color: '#1b5e20', fontSize: '0.9rem', fontWeight: 500 }}>
                  {verificationInfo}
                </Typography>
              </Box>
            )}

            <Box component="form" onSubmit={onSubmit} sx={{ mt: 3 }}>
              <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Email Address"
                name="email"
                autoComplete="email"
                autoFocus
                onChange={onChange}
                onBlur={onEmailBlur}
                error={!!emailError}
                helperText={emailError}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailOutlinedIcon sx={{ color: '#d32f2f' }} />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                id="password"
                autoComplete="current-password"
                onChange={onChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon sx={{ color: '#d32f2f' }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(prev => !prev)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.5 }}>
                <FormControlLabel
                  control={<Checkbox checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} sx={{ color: '#e53935', '&.Mui-checked': { color: '#d32f2f' } }} />}
                  label="Remember me"
                  sx={{ '& .MuiFormControlLabel-label': { fontSize: '0.92rem' } }}
                />
                <Button
                  type="button"
                  component={Link}
                  to="/forgot-password?role=client"
                  sx={{
                    color: '#d32f2f',
                    fontWeight: 600,
                    textTransform: 'none',
                    minWidth: 'auto',
                    px: 0,
                  }}
                >
                  Forgot password?
                </Button>
              </Stack>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{
                  mt: 2,
                  mb: 2,
                  height: 50,
                  backgroundColor: '#e53935',
                  color: '#fff',
                  fontWeight: 700,
                  boxShadow: '0 8px 18px rgba(229, 57, 53, 0.3)',
                  transition: 'all 0.25s ease',
                  '&:hover': {
                    backgroundColor: '#d32f2f',
                    boxShadow: '0 10px 22px rgba(211, 47, 47, 0.35)',
                    transform: 'translateY(-1px)',
                  },
                }}
              >
                Sign In
              </Button>
              <Button
                type="button"
                fullWidth
                variant="text"
                onClick={resendVerification}
                disabled={resendingVerification}
                sx={{ mb: 1.5, color: '#e53935', fontWeight: 700, textTransform: 'none' }}
              >
                {resendingVerification ? 'Sending verification...' : 'Resend verification email'}
              </Button>

              <Box sx={{ my: 2 }}>
                <Divider>
                  <Typography sx={{ color: '#b06b6b', fontWeight: 600, fontSize: '0.86rem' }}>OR</Typography>
                </Divider>
              </Box>

              <Button
                type="button"
                fullWidth
                variant="outlined"
                startIcon={<GoogleIcon />}
                sx={{
                  mb: 2,
                  height: 48,
                  borderColor: '#ef9a9a',
                  color: '#b71c1c',
                  fontWeight: 600,
                  textTransform: 'none',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: '#e53935',
                    backgroundColor: '#fff5f5',
                  },
                }}
              >
                Continue with Google
              </Button>

              <Button component={Link} to="/register" fullWidth sx={{ color: '#e53935', fontWeight: 'bold', textTransform: 'none' }}>
                Don't have an account? Sign Up
              </Button>
            </Box>
          </Paper>
        </Container>
      </Box>
    </>
  );
};

export default Login;
