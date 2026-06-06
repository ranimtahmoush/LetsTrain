import React, { useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useLocation } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ForgotPassword() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const roleHint = params.get('role') === 'trainer' ? 'trainer' : 'client';
  const signInPath = useMemo(
    () => (roleHint === 'trainer' ? '/trainer-portal-register' : '/login'),
    [roleHint],
  );

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post('http://localhost:5000/api/auth/forgot-password', {
        email: email.trim(),
      });
      setSuccess(res.data?.msg || 'If that email exists, a password reset link has been sent.');
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not send reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f4f6f8', py: { xs: 3, md: 6 } }}>
      <Container maxWidth="sm">
        <Paper elevation={0} sx={{ borderRadius: 2, p: { xs: 3, md: 4 }, border: '1px solid #dde5ec' }}>
          <Typography variant="h4" sx={{ fontWeight: 900, color: '#17212b', mb: 1 }}>
            Reset password
          </Typography>
          <Typography sx={{ color: '#6d7882', mb: 2.5 }}>
            Enter your email and we will send you a link to reset your password.
          </Typography>

          {error && (
            <Typography sx={{ color: '#c62828', fontWeight: 700, mb: 1.5 }}>
              {error}
            </Typography>
          )}
          {success && (
            <Typography sx={{ color: '#2e7d32', fontWeight: 700, mb: 1.5 }}>
              {success}
            </Typography>
          )}

          <Box component="form" onSubmit={onSubmit}>
            <TextField
              label="Email address"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
              fullWidth
              required
              sx={{ mb: 2 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailOutlinedIcon sx={{ color: '#e53935' }} />
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} justifyContent="space-between">
              <Button
                component={Link}
                to={signInPath}
                variant="outlined"
                sx={{ textTransform: 'none', fontWeight: 800 }}
              >
                Back to sign in
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
                sx={{
                  textTransform: 'none',
                  fontWeight: 900,
                  bgcolor: '#e53935',
                  '&:hover': { bgcolor: '#c62828' },
                }}
              >
                {loading ? 'Sending link...' : 'Send reset link'}
              </Button>
            </Stack>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

export default ForgotPassword;
