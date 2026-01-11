document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const uploadArea = document.getElementById('upload-area');
    const imageInput = document.getElementById('imageInput');
    const imagePreview = document.getElementById('image-preview');
    const imagePreviewContainer = document.getElementById('image-preview-container');
    const predictBtn = document.getElementById('predict-btn');
    const resultSection = document.getElementById('result-section');
    const resultClass = document.getElementById('result-class');
    const resultConfidence = document.getElementById('result-confidence');
    const loadingDiv = document.getElementById('loading');

    // Camera Elements
    const videoFeed = document.getElementById('video-feed');
    const canvas = document.getElementById('canvas');
    const startCameraBtn = document.getElementById('start-camera-btn');
    const captureBtn = document.getElementById('capture-btn');

    let stream = null;
    let currentFile = null; // Store the selected file

    // --- Upload Tab Logic ---

    // Trigger file input when clicking on upload area
    uploadArea.addEventListener('click', () => {
        imageInput.click();
    });

    // Handle file selection
    imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        handleFile(file);
    });

    // Drag and Drop support
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('bg-light');
        uploadArea.style.borderColor = '#2ecc71';
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('bg-light');
        uploadArea.style.borderColor = '#dee2e6';
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('bg-light');
        uploadArea.style.borderColor = '#dee2e6';
        const file = e.dataTransfer.files[0];
        handleFile(file);
    });

    function handleFile(file) {
        if (file && file.type.startsWith('image/')) {
            currentFile = file; // Save the file to the variable
            const reader = new FileReader();
            reader.onload = (e) => {
                imagePreview.src = e.target.result;
                imagePreviewContainer.classList.remove('d-none');
                predictBtn.disabled = false;

                // Hide previous results
                resultSection.classList.add('d-none');
            };
            reader.readAsDataURL(file);
        }
    }

    // Predict Button Click (Upload)
    predictBtn.addEventListener('click', () => {
        if (currentFile) {
            sendPredictionRequest(currentFile);
        } else {
            // Fallback if currentFile is null for some reason (e.g. browser refresh issues)
            const file = imageInput.files[0];
            if (file) sendPredictionRequest(file);
        }
    });

    // --- Camera Tab Logic ---

    startCameraBtn.addEventListener('click', async () => {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
            videoFeed.srcObject = stream;
            startCameraBtn.classList.add('d-none');
            captureBtn.classList.remove('d-none');
        } catch (err) {
            console.error("Error accessing camera: ", err);
            alert("Could not access camera. Please allow camera permissions.");
        }
    });

    captureBtn.addEventListener('click', () => {
        const context = canvas.getContext('2d');
        canvas.width = videoFeed.videoWidth;
        canvas.height = videoFeed.videoHeight;
        context.drawImage(videoFeed, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
            const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
            sendPredictionRequest(file);
        }, 'image/jpeg');
    });

    // Stop camera when switching tabs
    const uploadTabBtn = document.getElementById('pills-upload-tab');
    uploadTabBtn.addEventListener('click', () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            videoFeed.srcObject = null;
            startCameraBtn.classList.remove('d-none');
            captureBtn.classList.add('d-none');
        }
    });

    // --- API Request ---

    function sendPredictionRequest(file) {
        // Show loading, hide result
        loadingDiv.classList.remove('d-none');
        resultSection.classList.add('d-none');
        predictBtn.disabled = true;
        captureBtn.disabled = true;

        const formData = new FormData();
        formData.append('file', file);

        fetch('/predict', {
            method: 'POST',
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                loadingDiv.classList.add('d-none');
                predictBtn.disabled = false;
                captureBtn.disabled = false;

                if (data.error) {
                    alert('Error: ' + data.error);
                } else {
                    resultClass.textContent = data.class_name.replace(/_/g, ' '); // Format name
                    resultConfidence.textContent = (data.confidence * 100).toFixed(2) + '%';
                    resultSection.classList.remove('d-none');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                loadingDiv.classList.add('d-none');
                predictBtn.disabled = false;
                captureBtn.disabled = false;
                alert('An error occurred while predicting.');
            });
    }
});
