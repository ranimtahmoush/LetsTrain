import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Box,
  Typography,
  Button,
  TextField,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';

const Booking = () => {
  const { trainerId } = useParams();
  const [form, setForm] = useState({ date: '', time: '', duration: 60, notes: '' });
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchAvailableSlots = useCallback(async () => {
    if (!form.date || !trainerId) return;

    setLoadingSlots(true);
    setError('');
    try {
      const response = await axios.get(
        `http://localhost:5000/api/bookings/availability/${trainerId}/${form.date}?duration=${form.duration}`
      );
      setAvailableSlots(response.data.availableSlots || []);
      setForm((prev) => ({ ...prev, time: '' }));
    } catch (err) {
      setAvailableSlots([]);
      setError(err.response?.data?.msg || 'Unable to load available times');
    } finally {
      setLoadingSlots(false);
    }
  }, [form.date, form.duration, trainerId]);

  useEffect(() => {
    fetchAvailableSlots();
  }, [fetchAvailableSlots]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'duration' ? { time: '' } : {}),
    }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const token = localStorage.getItem('token');
    try {
      const res = await axios.post(
        'http://localhost:5000/api/bookings',
        {
          trainerId,
          date: form.date,
          time: form.time,
          duration: parseInt(form.duration, 10),
          notes: form.notes,
        },
        {
          headers: { 'x-auth-token': token },
        }
      );

      await axios.post(
        'http://localhost:5000/api/payments',
        { bookingId: res.data._id },
        {
          headers: { 'x-auth-token': token },
        }
      );
      navigate('/client-dashboard');
    } catch (err) {
      setError('Booking failed: ' + (err.response?.data?.msg || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, borderRadius: 3, boxShadow: '0 2px 12px rgba(229,57,53,0.08)' }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#e53935', mb: 3, textAlign: 'center' }}>
            Book a Session
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Box component="form" onSubmit={onSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <DatePicker
              label="Select Date"
              value={form.date ? dayjs(form.date) : null}
              onChange={(newDate) => {
                if (newDate) {
                  setForm((prev) => ({ ...prev, date: newDate.format('YYYY-MM-DD'), time: '' }));
                }
              }}
              minDate={dayjs()}
              slotProps={{
                textField: {
                  fullWidth: true,
                  required: true,
                },
              }}
            />

            <FormControl fullWidth>
              <InputLabel>Duration</InputLabel>
              <Select
                name="duration"
                value={form.duration}
                label="Duration"
                onChange={onChange}
              >
                <MenuItem value={30}>30 minutes</MenuItem>
                <MenuItem value={45}>45 minutes</MenuItem>
                <MenuItem value={60}>1 hour</MenuItem>
              </Select>
            </FormControl>

            <Button
              type="button"
              variant="outlined"
              onClick={fetchAvailableSlots}
              disabled={!form.date || loadingSlots}
              sx={{
                borderColor: '#e53935',
                color: '#e53935',
                fontWeight: 700,
                py: 1.2,
                borderRadius: 2,
                '&:hover': { borderColor: '#b71c1c', bgcolor: '#fff5f5' },
              }}
            >
              {loadingSlots ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
              {loadingSlots ? 'Loading times...' : 'Load available times'}
            </Button>

            <FormControl fullWidth required>
              <InputLabel>Select Time</InputLabel>
              <Select
                name="time"
                value={form.time}
                label="Select Time"
                onChange={onChange}
                disabled={!form.date || loadingSlots || !availableSlots.length}
              >
                {availableSlots.map((slot) => (
                  <MenuItem key={slot} value={slot}>
                    {slot}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {!loadingSlots && form.date && !availableSlots.length && (
              <Alert severity="warning">
                No available slots for this date and duration.
              </Alert>
            )}

            <TextField
              label="Notes (optional)"
              name="notes"
              value={form.notes}
              onChange={onChange}
              multiline
              rows={3}
              fullWidth
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading || !form.date || !form.time || !availableSlots.length}
              sx={{
                backgroundColor: '#e53935',
                color: '#fff',
                fontWeight: 700,
                py: 1.5,
                borderRadius: 2,
                mt: 2,
                '&:hover': { backgroundColor: '#b71c1c' },
              }}
            >
              {loading ? 'Booking...' : 'Book and Pay'}
            </Button>
          </Box>
        </Paper>
      </Container>
    </LocalizationProvider>
  );
};

export default Booking;
