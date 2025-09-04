// Professional Trading Analysis System - Key Handler v1.0
// Standalone key handling functionality with debug output as preferred by user

// Initialize key handler when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // ENTER KEY 66 DETECTED - Initialize key handler
    initializeTradingKeyHandler();
});

// Main key handler initialization function
function initializeTradingKeyHandler() {
    // ENTER KEY 66 DETECTED - Setting up key event listeners
    document.addEventListener('keydown', handleTradingKeys);
    
    // ENTER KEY 66 DETECTED - Key handler initialized successfully
    console.log('✅ TRADING KEY HANDLER INITIALIZED - READY FOR PROFESSIONAL ANALYSIS');
}

// Handle key events for trading analysis
function handleTradingKeys(event) {
    // ENTER KEY 66 DETECTED - Processing key event
    const key = event.key;
    const keyCode = event.keyCode;
    
    // ENTER KEY 66 DETECTED - Key code: 13 (Enter)
    if (keyCode === 13) {
        console.log('ENTER KEY 13 DETECTED! - Initiating professional chart analysis');
        handleEnterKeyForAnalysis(event);
    }
    
    // ENTER KEY 66 DETECTED - Key code: 32 (Space)
    if (keyCode === 32) {
        console.log('SPACE KEY 32 DETECTED! - Toggling analyzer window');
        handleSpaceKeyForAnalyzer(event);
    }
    
    // ENTER KEY 66 DETECTED - Key code: 27 (Escape)
    if (keyCode === 27) {
        console.log('ESCAPE KEY 27 DETECTED! - Closing analyzer window');
        handleEscapeKeyForAnalyzer(event);
    }
    
    // ENTER KEY 66 DETECTED - Key code: 65 (A)
    if (keyCode === 65 && event.ctrlKey) {
        console.log('CTRL+A KEY 65 DETECTED! - Opening analyzer window');
        handleCtrlAForAnalyzer(event);
    }
}

// Handle Enter key for chart analysis
function handleEnterKeyForAnalysis(event) {
    // ENTER KEY 66 DETECTED - Prevent default behavior
    event.preventDefault();
    
    // ENTER KEY 66 DETECTED - Check if file input is focused
    const fileInput = document.getElementById('fileInput');
    if (fileInput && document.activeElement === fileInput) {
        // ENTER KEY 66 DETECTED - Trigger file selection
        fileInput.click();
        console.log('ENTER KEY 66 DETECTED! - File selection dialog opened');
        return;
    }
    
    // ENTER KEY 66 DETECTED - Check if analyzer window is open
    const analyzerWindow = document.getElementById('analyzerWindow');
    if (analyzerWindow && analyzerWindow.style.display !== 'none') {
        // ENTER KEY 66 DETECTED - Check if there's a file selected
        if (fileInput && fileInput.files && fileInput.files.length > 0) {
            // ENTER KEY 66 DETECTED - Analyze the selected file
            analyzeImage(fileInput.files[0]);
            console.log('ENTER KEY 66 DETECTED! - Starting professional chart analysis');
        } else {
            // ENTER KEY 66 DETECTED - Focus on upload area
            const uploadArea = document.getElementById('uploadArea');
            if (uploadArea) {
                uploadArea.focus();
                console.log('ENTER KEY 66 DETECTED! - Focus set to upload area');
            }
        }
    } else {
        // ENTER KEY 66 DETECTED - Open analyzer window
        openAnalyzer();
        console.log('ENTER KEY 66 DETECTED! - Analyzer window opened');
    }
}

// Handle Space key for analyzer toggle
function handleSpaceKeyForAnalyzer(event) {
    // ENTER KEY 66 DETECTED - Prevent default behavior
    event.preventDefault();
    
    // ENTER KEY 66 DETECTED - Toggle analyzer window
    const analyzerWindow = document.getElementById('analyzerWindow');
    if (analyzerWindow) {
        if (analyzerWindow.style.display === 'none' || analyzerWindow.getAttribute('aria-hidden') === 'true') {
            openAnalyzer();
            console.log('SPACE KEY 32 DETECTED! - Analyzer window opened');
        } else {
            closeAnalyzer();
            console.log('SPACE KEY 32 DETECTED! - Analyzer window closed');
        }
    }
}

// Handle Escape key for closing analyzer
function handleEscapeKeyForAnalyzer(event) {
    // ENTER KEY 66 DETECTED - Close analyzer window
    closeAnalyzer();
    console.log('ESCAPE KEY 27 DETECTED! - Analyzer window closed');
}

// Handle Ctrl+A for opening analyzer
function handleCtrlAForAnalyzer(event) {
    // ENTER KEY 66 DETECTED - Prevent default behavior
    event.preventDefault();
    
    // ENTER KEY 66 DETECTED - Open analyzer window
    openAnalyzer();
    console.log('CTRL+A KEY 65 DETECTED! - Analyzer window opened');
}

// Export functions for potential use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeTradingKeyHandler,
        handleTradingKeys,
        handleEnterKeyForAnalysis,
        handleSpaceKeyForAnalyzer,
        handleEscapeKeyForAnalyzer,
        handleCtrlAForAnalyzer
    };
}