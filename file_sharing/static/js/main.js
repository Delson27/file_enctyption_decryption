document.addEventListener('DOMContentLoaded', function() {
    // Handle plan selection
    const planButtons = document.querySelectorAll('.select-plan-btn');
    planButtons.forEach(button => {
        button.addEventListener('click', function() {
            const plan = this.getAttribute('data-plan');
            if (plan) {
                window.location.href = `/signup?plan=${plan}`;
            } else {
                window.location.href = '/signup';
            }
        });
    });

    // Handle get started button
    const getStartedBtn = document.querySelector('.get-started-btn');
    if (getStartedBtn) {
        getStartedBtn.addEventListener('click', function() {
            window.location.href = '/signup';
        });
    }
}); 