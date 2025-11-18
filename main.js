// Firebase configuration - REPLACE THESE VALUES WITH YOUR ACTUAL FIREBASE PROJECT DETAILS
const firebaseConfig = {
   apiKey: "AIzaSyA_EA5GeVqHLLRs4rVPcMVbdsjh6fzt3YU",
  authDomain: "urban-environment-d2b66.firebaseapp.com",
  projectId: "urban-environment-d2b66",
  storageBucket: "urban-environment-d2b66.firebasestorage.app",
  messagingSenderId: "178364561387",
  appId: "1:178364561387:web:96ac2a39d915984c308bae"
};


// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase Authentication and Firestore
const auth = firebase.auth();
const db = firebase.firestore();

// DOM Elements
const loginModal = document.getElementById('loginModal');
const signupModal = document.getElementById('signupModal');
const closeLogin = document.getElementById('closeLogin');
const closeSignup = document.getElementById('closeSignup');
const switchToSignup = document.getElementById('switchToSignup');
const switchToLogin = document.getElementById('switchToLogin');
const reviewForm = document.getElementById('reviewForm');
const reviewList = document.getElementById('reviewList');
const reviewFormContainer = document.getElementById('reviewFormContainer');
const profileLink = document.getElementById('profileLink');

// Modal functionality
closeLogin.addEventListener('click', () => {
    loginModal.style.display = 'none';
});

closeSignup.addEventListener('click', () => {
    signupModal.style.display = 'none';
});

switchToSignup.addEventListener('click', (e) => {
    e.preventDefault();
    loginModal.style.display = 'none';
    signupModal.style.display = 'flex';
});

switchToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    signupModal.style.display = 'none';
    loginModal.style.display = 'flex';
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    if (e.target === loginModal) {
        loginModal.style.display = 'none';
    }
    if (e.target === signupModal) {
        signupModal.style.display = 'none';
    }
});

// Profile link handler
profileLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (auth.currentUser) {
        const target = document.querySelector('#profile');
        if (target) {
            window.scrollTo({
                top: target.offsetTop - 60,
                behavior: 'smooth'
            });
        }
    } else {
        loginModal.style.display = 'flex';
    }
});

// Firebase Authentication Functions
// Sign up new users
document.getElementById('signupForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirm').value;
    
    if (password !== confirmPassword) {
        alert('Passwords do not match!');
        return;
    }
    
    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // Signed up successfully
            const user = userCredential.user;
            
            // Save user data to Firestore
            return db.collection('users').doc(user.uid).set({
                name: name,
                email: email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        })
        .then(() => {
            alert('Account created successfully!');
            signupModal.style.display = 'none';
            document.getElementById('signupForm').reset();
        })
        .catch((error) => {
            console.error('Error signing up:', error);
            alert('Error creating account: ' + error.message);
        });
});

// Login existing users
document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // Signed in successfully
            loginModal.style.display = 'none';
            document.getElementById('loginForm').reset();
        })
        .catch((error) => {
            console.error('Error signing in:', error);
            alert('Error signing in: ' + error.message);
        });
});

// Auth state observer
auth.onAuthStateChanged((user) => {
    if (user) {
        // User is signed in
        
        // Get user data from Firestore
        db.collection('users').doc(user.uid).get()
            .then((doc) => {
                const name = doc.exists ? doc.data().name : user.email;
                const profileContent = document.getElementById('profileContent');
                profileContent.innerHTML = `
                    <p>Welcome, ${name}</p>
                    <button class="btn" id="logoutBtn">Logout</button>
                `;
                document.getElementById('logoutBtn').addEventListener('click', () => {
                    auth.signOut();
                });
            })
            .catch((error) => {
                console.error('Error getting user data:', error);
                const profileContent = document.getElementById('profileContent');
                profileContent.innerHTML = `
                    <p>Welcome, ${user.email}</p>
                    <button class="btn" id="logoutBtn">Logout</button>
                `;
                document.getElementById('logoutBtn').addEventListener('click', () => {
                    auth.signOut();
                });
            });
        
        // Show review form for logged-in users
        reviewFormContainer.style.display = 'block';
        
        // Load reviews
        loadReviews();
    } else {
        // User is signed out
        
        // Hide review form for non-logged-in users
        reviewFormContainer.style.display = 'none';
        
        // Clear reviews
        reviewList.innerHTML = '<p>Please log in to see reviews.</p>';
        
        // Set profile content
        document.getElementById('profileContent').innerHTML = `<p>Please log in to view your profile.</p>`;
    }
});

// Review Functions
// Submit review
reviewForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const user = auth.currentUser;
    if (!user) {
        alert('Please log in to submit a review.');
        return;
    }
    
    const title = document.getElementById('reviewTitle').value;
    const content = document.getElementById('reviewContent').value;
    
    // Add review to Firestore
    db.collection('reviews').add({
        userId: user.uid,
        userName: user.displayName || user.email.split('@')[0],
        title: title,
        content: content,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    })
    .then(() => {
        // Review added successfully
        reviewForm.reset();
        loadReviews(); // Reload reviews to show the new one
    })
    .catch((error) => {
        console.error('Error adding review:', error);
        alert('Error submitting review: ' + error.message);
    });
});

// Load reviews from Firestore
function loadReviews() {
    reviewList.innerHTML = '<p>Loading reviews...</p>';
    
    db.collection('reviews')
        .orderBy('timestamp', 'desc')
        .get()
        .then((querySnapshot) => {
            reviewList.innerHTML = '';
            
            if (querySnapshot.empty) {
                reviewList.innerHTML = '<p>No reviews yet. Be the first to share your thoughts!</p>';
                return;
            }
            
            querySnapshot.forEach((doc) => {
                const review = doc.data();
                const reviewItem = document.createElement('div');
                reviewItem.className = 'review-item';
                
                const date = review.timestamp ? review.timestamp.toDate() : new Date();
                const dateString = date.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                });
                
                reviewItem.innerHTML = `
                    <div class="review-header">
                        <span class="review-author">${review.userName}</span>
                        <span class="review-date">${dateString}</span>
                    </div>
                    <h4>${review.title}</h4>
                    <p>${review.content}</p>
                `;
                
                reviewList.appendChild(reviewItem);
            });
        })
        .catch((error) => {
            console.error('Error loading reviews:', error);
            reviewList.innerHTML = '<p>Error loading reviews. Please try again later.</p>';
        });
}

// Smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        if (this.id !== 'profileLink') {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            let targetElement;
            if (targetId === '#about') {
                // Scroll to the bottom of the page for "About & Contact"
                targetElement = document.querySelector('footer');
                if (targetElement) {
                    window.scrollTo({
                        top: targetElement.offsetTop + targetElement.offsetHeight,
                        behavior: 'smooth'
                    });
                }
            } else {
                // Handle other sections normally
                targetElement = document.querySelector(targetId);
                if (targetElement) {
                    window.scrollTo({
                        top: targetElement.offsetTop - 60,
                        behavior: 'smooth'
                    });
                }
            }
        }
    });
});

// Function to show topic details (placeholder)
function showTopic(topic) {
    alert(`Showing details for: ${topic}`);
    // In a real implementation, this would display more information about the selected topic
}

// Add some interactive effects to elements on scroll
window.addEventListener('scroll', () => {
    const header = document.querySelector('header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(240, 247, 240, 0.5)';
        header.style.boxShadow = '0 3px 15px rgba(0, 0, 0, 0.1)';
    } else {
        header.style.background = 'rgba(240, 247, 240, 0.4)';
        header.style.boxShadow = '0 3px 15px rgba(0, 0, 0, 0.1)';
    }
});

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
    console.log('Urban Green Spaces website loaded');
});