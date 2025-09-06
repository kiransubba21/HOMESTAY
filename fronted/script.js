document.addEventListener('DOMContentLoaded', () => {

    // --- Booking Modal Functionality ---
    const homestayModal = document.getElementById('homestay-booking-modal');
    const openHomestayModalNav = document.getElementById('open-homestay-modal-nav');
    const openHomestayModalHome = document.getElementById('open-homestay-modal-home');
    const closeButton = homestayModal ? homestayModal.querySelector('.close-button') : null;
    const homestayBookingForm = document.getElementById('homestay-booking-form');
    const confirmationMessage = document.getElementById('confirmation-message');
    const successTickPopup = document.getElementById('success-tick-popup'); // Reference to the tick popup

    function openModal() {
        if (homestayModal) {
            homestayModal.style.display = 'block';
            document.body.style.overflow = 'hidden'; // Prevent scrolling
            if (confirmationMessage) confirmationMessage.style.display = 'none';
            if (homestayBookingForm) {
                homestayBookingForm.reset(); // Clear form on open
                homestayBookingForm.style.display = 'block'; // Ensure form is visible
            }
        }
    }

    function closeModal() {
        if (homestayModal) {
            homestayModal.style.display = 'none';
            document.body.style.overflow = ''; // Restore scrolling
        }
    }

    if (openHomestayModalNav) {
        openHomestayModalNav.addEventListener('click', (e) => {
            e.preventDefault();
            openModal();
        });
    }

    if (openHomestayModalHome) {
        openHomestayModalHome.addEventListener('click', (e) => {
            e.preventDefault();
            openModal();
        });
    }

    if (closeButton) {
        closeButton.addEventListener('click', closeModal);
    }

    if (homestayModal) {
        window.addEventListener('click', (event) => {
            if (event.target === homestayModal) {
                closeModal();
            }
        });
    }

    // --- Booking Form Submission (UPDATED FOR BACKEND) ---
    if (homestayBookingForm) {
        homestayBookingForm.addEventListener('submit', async (e) => { // Added 'async'
            e.preventDefault();
            console.log('Attempting to submit booking to backend...');

            // Get form data
            const bookingData = {
                checkinDate: document.getElementById('checkin-date').value,
                checkoutDate: document.getElementById('checkout-date').value,
                numGuests: parseInt(document.getElementById('num-guests').value),
                fullName: document.getElementById('full-name').value,
                email: document.getElementById('email').value,
                phone: document.getElementById('phone').value
            };

            // Basic validation
            if (!bookingData.checkinDate || !bookingData.checkoutDate || !bookingData.numGuests ||
                !bookingData.fullName || !bookingData.email || !bookingData.phone) {
                alert('Please fill in all booking details.');
                console.warn('Booking form validation failed: Missing fields.');
                return;
            }

            try {
                // Send data to your Express backend
                const response = await fetch('http://localhost:3000/api/bookings', { // IMPORTANT: Use your backend URL
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(bookingData)
                });

                const result = await response.json();
                console.log('Backend response for booking:', result);

                if (response.ok) { // Check if the response status is 2xx
                    if (homestayBookingForm) homestayBookingForm.style.display = 'none';
                    if (confirmationMessage) confirmationMessage.style.display = 'block';
                    if (successTickPopup) successTickPopup.style.display = 'flex'; // SHOW THE TICK POPUP

                    setTimeout(() => {
                        if (successTickPopup) successTickPopup.style.display = 'none'; // HIDE THE TICK POPUP
                        closeModal();
                        if (confirmationMessage) confirmationMessage.style.display = 'none';
                        if (homestayBookingForm) homestayBookingForm.style.display = 'block';
                    }, 3000); // Popup visible for 3 seconds
                    alert('Booking successful! Confirmation email sent.');
                } else {
                    alert(`Booking failed: ${result.message || 'Server error'}`);
                    console.error('Booking failed on backend:', result);
                }
            } catch (error) {
                console.error('Error submitting booking:', error);
                alert('An error occurred while trying to book. Please try again later.');
            }
        });
    }

    // --- Review Section Functionality (UPDATED FOR BACKEND) ---
    const reviewForm = document.getElementById('review-form');
    const reviewsList = document.getElementById('reviews-list');
    const averageRatingDisplay = document.getElementById('average-rating-display');
    const averageStarsContainer = document.getElementById('average-stars');
    const totalReviewsCount = document.getElementById('total-reviews-count');

    // Helper to render star HTML using Font Awesome
    function renderStarsHtml(rating) {
        let stars = '';
        for (let i = 1; i <= 5; i++) {
            stars += `<i class="fas fa-star star-icon ${i <= rating ? 'star-filled' : 'star-empty'}"></i>`;
        }
        return stars;
    }

    async function renderReviews() { // Added 'async'
        if (!reviewsList) {
            console.error('Reviews list element (#reviews-list) not found.');
            return;
        }

        console.log('Attempting to fetch reviews from backend...');
        reviewsList.innerHTML = ''; // Clear existing reviews
        let reviews = []; // Reset reviews array for fresh fetch

        try {
            const response = await fetch('http://localhost:3000/api/reviews');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            reviews = await response.json();

            if (reviews.length === 0) {
                reviewsList.innerHTML = '<p class="no-reviews-message">No reviews yet. Be the first to share your experience!</p>';
            } else {
                // Sort reviews by date, newest first
                reviews.sort((a, b) => new Date(b.date) - new Date(a.date));

                reviews.forEach(review => {
                    const reviewCard = document.createElement('div');
                    reviewCard.classList.add('review-card');
                    reviewCard.innerHTML = `
                        <div class="review-header">
                            <div class="profile-circle">${review.reviewerName ? review.reviewerName.charAt(0).toUpperCase() : "?"}</div>
                            <div class="reviewer-info">
                                <div class="reviewer-name-display">${review.reviewerName || "Anonymous"}</div>
                                <div class="review-stars-flex">${renderStarsHtml(review.rating)}</div>
                            </div>
                        </div>
                        <div class="review-title">${review.title ? review.title : ""}</div>
                        <div class="review-text">${review.text}</div>
                        <div class="review-date">${new Date(review.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                    `;
                    reviewsList.appendChild(reviewCard);
                });
            }
            updateAverageRating(reviews); // Pass reviews to update function
        } catch (error) {
            console.error('Failed to fetch reviews from backend:', error);
            reviewsList.innerHTML = '<p class="no-reviews-message">Failed to load reviews. Please try again later.</p>';
            updateAverageRating([]); // Reset average if fetch fails
        }
    }

    function updateAverageRating(currentReviews) { // Added currentReviews parameter
        if (!averageRatingDisplay || !averageStarsContainer || !totalReviewsCount) {
            console.warn('Review summary elements not found. Skipping average rating update.');
            return;
        }

        if (currentReviews.length === 0) {
            averageRatingDisplay.textContent = 'N/A';
            averageStarsContainer.innerHTML = '';
            totalReviewsCount.textContent = '(0 Reviews)';
            return;
        }

        const totalRating = currentReviews.reduce((sum, review) => sum + review.rating, 0);
        const average = (totalRating / currentReviews.length).toFixed(1);
        averageRatingDisplay.textContent = average;

        averageStarsContainer.innerHTML = renderStarsHtml(Math.round(parseFloat(average)));
        totalReviewsCount.textContent = `(${currentReviews.length} Review${currentReviews.length === 1 ? '' : 's'})`;
    }

    // Handle review form submission
    if (reviewForm) {
        reviewForm.addEventListener('submit', async (e) => { // Added 'async'
            e.preventDefault();
            console.log('Review form submission event triggered.');

            const selectedRating = document.querySelector('input[name="rating"]:checked');
            if (!selectedRating) {
                alert('Please select a star rating before submitting your review.');
                return;
            }

            const newReview = {
                rating: parseInt(selectedRating.value),
                reviewerName: document.getElementById('reviewer-name').value,
                email: document.getElementById('reviewer-email').value,
                title: document.getElementById('review-title').value,
                text: document.getElementById('review-text').value,
                date: new Date().toISOString()
            };

            // Basic validation
            if (!newReview.reviewerName || !newReview.email || !newReview.title || !newReview.text) {
                alert('Please fill in all required fields (Name, Email, Title, Review).');
                return;
            }

            console.log('New review data to send:', newReview);

            try {
                const response = await fetch('http://localhost:3000/api/reviews', { // IMPORTANT: Use your backend URL
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(newReview)
                });

                const result = await response.json();
                console.log('Backend response for review:', result);

                if (response.ok) {
                    reviewForm.reset();
                    await renderReviews(); // Re-fetch and re-render all reviews from backend
                    alert('Thank you for your review!');
                } else {
                    alert(`Failed to submit review: ${result.message || 'Server error'}`);
                    console.error('Review submission failed on backend:', result);
                }
            } catch (error) {
                console.error('Error submitting review:', error);
                alert('An error occurred while submitting your review. Please try again later.');
            }
        });
    }

    // Initial load and render of reviews when the page loads
    console.log('Initial call to renderReviews() on DOMContentLoaded.');
    renderReviews();

    // --- Gallery Slider Functionality ---
    let slideIndex = 1;
    const slides = document.querySelectorAll('.slide');
    const dotsContainer = document.getElementById('dots-container');

    if (slides.length > 0 && dotsContainer) {
        dotsContainer.innerHTML = ''; // Clear existing dots
        for (let i = 0; i < slides.length; i++) {
            const dot = document.createElement('span');
            dot.classList.add('dot');
            dot.addEventListener('click', () => currentSlide(i + 1));
            dotsContainer.appendChild(dot);
        }
    }
    const dots = document.querySelectorAll('.dot');

    function showSlides(n) {
        if (slides.length === 0) return;

        if (n > slides.length) { slideIndex = 1; }
        if (n < 1) { slideIndex = slides.length; }

        for (let i = 0; i < slides.length; i++) {
            slides[i].style.display = "none";
        }
        for (let i = 0; i < dots.length; i++) {
            dots[i].className = dots[i].className.replace(" active", "");
        }
        slides[slideIndex - 1].style.display = "block";
        dots[slideIndex - 1].className += " active";
    }

    window.plusSlides = function(n) {
        showSlides(slideIndex += n);
    };
    window.currentSlide = function(n) {
        showSlides(slideIndex = n);
    };

    if (slides.length > 0) {
        showSlides(slideIndex);
    }

    // --- Loader Functionality ---
    function loader() {
        const loaderContainer = document.querySelector('.loader-container');
        if (loaderContainer) {
            loaderContainer.classList.add('fade-out');
        }
    }

    function fadeOut() {
        setInterval(loader, 3000);
    }

    window.onload = fadeOut;

    // --- Scroll Top Button ---
    const scrollTop = document.querySelector("#scroll-top");

    if (scrollTop) {
        window.addEventListener("scroll", () => {
            if (window.pageYOffset > 100) {
                scrollTop.classList.add("active");
            } else {
                scrollTop.classList.remove("active");
            }
        });
    }
});
