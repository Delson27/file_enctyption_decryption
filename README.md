# Secure File Sharing Application

Web application for secure file sharing with password-based encryption and decryption.

## Features

- User authentication (signup/login)
- Password-based file encryption (AES-128-CBC)
- Drag-and-drop file upload
- Share files via unique links
- File management dashboard
- Responsive design

## Installation

1. Install dependencies:

```bash
pip install -r requirements.txt
```

2. Run the application:

```bash
python app.py
```

3. Open browser: `http://localhost:5000`

## Usage

1. **Sign up** - Create an account
2. **Upload** - Select file and set encryption password
3. **Share** - Copy the generated link and share with password
4. **Download** - Recipient enters password to decrypt and download

## Technology Stack

- **Backend**: Flask (Python)
- **Database**: SQLite
- **Encryption**: Fernet (AES-128-CBC), PBKDF2-HMAC-SHA256
- **Frontend**: HTML, CSS, JavaScript
- **Icons**: Font Awesome 6.0

## Security

- PBKDF2 key derivation (480,000 iterations)
- AES-128-CBC encryption via Fernet
- Password hashing with Werkzeug
- Unique salt per file
- No encryption keys stored in database
- Secure session management
