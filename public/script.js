// Fallback script for static non-React deployment environments
document.addEventListener('DOMContentLoaded', () => {
    const splash = document.getElementById('splash-screen');
    if (splash) {
        // Automatically hide fallback splash screen after full load
        window.addEventListener('load', () => {
            setTimeout(() => {
                splash.style.opacity = '0';
                setTimeout(() => splash.remove(), 400);
            }, 1000);
        });
    }

    // Modern register PWA service worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/service-worker.js')
            .then(reg => console.log('Service Worker Registered Successfully:', reg))
            .catch(err => console.error('Service Worker Registration Failed:', err));
    }
});
