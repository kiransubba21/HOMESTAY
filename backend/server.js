const express = require('express');
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer'); // <-- Add this line
const app = express();
const PORT = 3000;
const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/homestay')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Define Booking schema and model
const bookingSchema = new mongoose.Schema({
  checkinDate: String,
  checkoutDate: String,
  numGuests: Number,
  fullName: String,
  email: String,
  phone: String,
  timestamp: { type: Date, default: Date.now }
});
const Booking = mongoose.model('Booking', bookingSchema);

// Define Review schema and model
const reviewSchema = new mongoose.Schema({
  rating: Number,
  reviewerName: String,
  email: String,
  title: String,
  text: String,
  date: { type: Date, default: Date.now }
});
const Review = mongoose.model('Review', reviewSchema);
// Middleware to parse JSON bodies
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../fronted')));

// In-memory storage (replace with DB or file for production)
let bookings = [];
let reviews = [];

// Nodemailer transporter setup (example using Gmail)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'klimboo85@gmail.com',      // replace with your email
    pass: 'asne yqdh gfee qvri'        // replace with your email password or app password
  }
});
// --- Add the init function here ---
function init() {
  console.log('Pokhera Bari Retreat backend initialized.');
  transporter.verify((error, success) => {
    if (error) {
      console.error('Nodemailer transporter error:', error);
    } else {
      console.log('Nodemailer transporter is ready to send emails.');
    }
  });
}
init();

// Get all bookings (for admin)
app.post('/api/bookings', (req, res) => {
  const booking = req.body;
  console.log('Received booking:', booking);

  Booking.create(booking)
    .then(savedBooking => {
      // Email to customer
      const customerMailOptions = {
        from: 'klimboo85@gmail.com',
        to: booking.email,
        subject: 'Booking Confirmation',
        text: `Thank you for your booking, ${booking.fullName}!\n\nDetails:\nCheck-in: ${booking.checkinDate}\nCheck-out: ${booking.checkoutDate}\nGuests: ${booking.numGuests}\nPhone: ${booking.phone}`
      };

      // Email to owner
      const ownerMailOptions = {
        from: 'klimboo85@gmail.com',
        to: 'kiran.subba@msu.edu.in',
        subject: 'New Booking Received',
        text: `New booking received from ${booking.fullName}.\n\nDetails:\nEmail: ${booking.email}\nCheck-in: ${booking.checkinDate}\nCheck-out: ${booking.checkoutDate}\nGuests: ${booking.numGuests}\nPhone: ${booking.phone}`
      };

      transporter.sendMail(customerMailOptions, (error, info) => {
        if (error) {
          console.error('Customer email error:', error);
        } else {
          console.log('Customer email sent:', info.response);
        }
        transporter.sendMail(ownerMailOptions, (ownerError, ownerInfo) => {
          if (ownerError) {
            console.error('Owner email error:', ownerError);
            return res.status(500).json({ message: 'Booking received, but email failed', booking: savedBooking });
          } else {
            console.log('Owner email sent:', ownerInfo.response);
          }
          res.status(201).json({ message: 'Booking received and emails sent', booking: savedBooking });
        });
      });
    })
    .catch(err => {
      console.error('Booking save error:', err);
      res.status(500).json({ message: 'Booking failed', error: err });
    });
});

// Review endpoint
app.post('/api/reviews', (req, res) => {
  const review = req.body;
  Review.create(review)
    .then(savedReview => {
      res.status(201).json({ message: 'Review received', review: savedReview });
    })
    .catch(err => {
      res.status(500).json({ message: 'Review failed', error: err });
    });
});
// Get all reviews
app.get('/api/reviews', async (req, res) => {
  try {
    const reviews = await Review.find();
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch reviews', error: err });
  }
});

// Example API endpoint (test)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
