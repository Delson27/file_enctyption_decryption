// Apply saved theme when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Get the current theme from localStorage or use system preference
    const prefersDarkScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const currentTheme = localStorage.getItem('theme') || (prefersDarkScheme.matches ? 'dark' : 'light');
    
    // Apply the saved theme
    document.documentElement.setAttribute('data-theme', currentTheme);
    
    // Update theme toggle if it exists on the page
    const themeToggle = document.getElementById('theme-switch');
    const themeLabel = document.getElementById('theme-label');
    
    if (themeToggle) {
        themeToggle.checked = (currentTheme === 'dark');
        if (themeLabel) {
            themeLabel.textContent = currentTheme === 'dark' ? 'Dark Mode' : 'Light Mode';
        }
    }
});

// Listen for theme changes from other pages
document.addEventListener('themeChanged', function(e) {
    document.documentElement.setAttribute('data-theme', e.detail.theme);
    
    // Update theme toggle if it exists on the page
    const themeToggle = document.getElementById('theme-switch');
    const themeLabel = document.getElementById('theme-label');
    
    if (themeToggle) {
        themeToggle.checked = (e.detail.theme === 'dark');
        if (themeLabel) {
            themeLabel.textContent = e.detail.theme === 'dark' ? 'Dark Mode' : 'Light Mode';
        }
    }
});
