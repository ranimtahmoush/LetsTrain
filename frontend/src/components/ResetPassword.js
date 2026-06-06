import React, { useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

const strongPasswordRegex = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const token = params.get('token') || '';
  const roleHint = params.get('role') === 'trainer' ? 'trainer' : 'client';
  const forgotPath = useMemo(
    () => `/forgot-password?role=${roleHint}`,
    [roleHint],
  );

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!token) {
      setError('Reset link is invalid or expired.');
      return;
    }
    if (!strongPasswordRegex.test(password)) {
      setError('Use at least 8 characters with a number and a special character.');
      return;
    }
    if (confirmPassword !== password) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post('http://localhost:5000/api/auth/reset-password', {
        token,
        password,
      });

      setSuccess(res.data?.msg || 'Password reset successful.');
      const redirectPath = res.data?.redirectPath || '/login?reset=1';
      setTimeout(() => navigate(redirectPath), 900);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f4f6f8', py: { xs: 3, md: 6 } }}>
      <Container maxWidth="sm">
        <Paper elevation={0} sx={{ borderRadius: 2, p: { xs: 3, md: 4 }, border: '1px solid #dde5ec' }}>
          <Typography variant="h4" sx={{ fontWeight: 900, color: '#17212b', mb: 1 }}>
            Choose new password
          </Typography>
          <Typography sx={{ color: '#6d7882', mb: 2.5 }}>
            Enter a new password for your account.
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
              label="New password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
              required
              fullWidth
              type={showPassword ? 'text' : 'password'}
              helperText="Use at least 8 characters with a number and a special character."
              sx={{ mb: 2 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlinedIcon sx={{ color: '#e53935' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword((prev) => !prev)}>
                      {showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              label="Confirm new password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setError('');
              }}
              required
              fullWidth
              type={showConfirmPassword ? 'text' : 'password'}
              sx={{ mb: 2.2 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlinedIcon sx={{ color: '#e53935' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowConfirmPassword((prev) => !prev)}>
                      {showConfirmPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} justifyContent="space-between">
              <Button component={Link} to={forgotPath} variant="outlined" sx={{ textTransform: 'none', fontWeight: 800 }}>
                Request new link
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
                {loading ? 'Resetting...' : 'Reset password'}
              </Button>
            </Stack>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

export default ResetPassword;

