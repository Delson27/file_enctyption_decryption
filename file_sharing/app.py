from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
import os
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import base64
import sqlite3
from functools import wraps
import uuid
from datetime import datetime

app = Flask(__name__)
app.secret_key = os.urandom(24)
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'txt', 'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'}

if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

# Database initialization
def init_db():
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS users
                 (id TEXT PRIMARY KEY, 
                  username TEXT, 
                  email TEXT UNIQUE, 
                  password TEXT,
                  storage_used INTEGER DEFAULT 0, 
                  storage_limit INTEGER DEFAULT 2147483648)''')
    
    c.execute('''CREATE TABLE IF NOT EXISTS files
                 (id TEXT PRIMARY KEY, 
                  user_id TEXT, 
                  filename TEXT, 
                  salt TEXT,
                  size INTEGER, 
                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                  FOREIGN KEY (user_id) REFERENCES users(id))''')
    conn.commit()
    conn.close()

init_db()

# Helper function to derive encryption key from password
def derive_key_from_password(password, salt):
    """
    Derive an encryption key from a password using PBKDF2.
    
    Args:
        password (str): User-provided password
        salt (bytes): Random salt for key derivation
    
    Returns:
        bytes: Fernet-compatible encryption key
    """
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=480000,  # High iteration count for security
    )
    key = base64.urlsafe_b64encode(kdf.derive(password.encode()))
    return key

# Login required decorator
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            # Store the original URL in the session
            session['next'] = request.url
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def index():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        # Store the next URL in the session if it exists in the request
        if 'next' in request.args:
            session['next'] = request.args.get('next')
        return render_template('login.html')
    
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    user = c.execute('SELECT * FROM users WHERE email = ?', (email,)).fetchone()
    conn.close()
    
    if user and check_password_hash(user[3], password):
        session['user_id'] = user[0]
        # Redirect to the 'next' URL if it exists, otherwise go to dashboard
        next_url = session.pop('next', None)
        redirect_url = next_url if next_url else url_for('dashboard')
        return jsonify({'success': True, 'redirect': redirect_url})
    
    return jsonify({'success': False, 'message': 'Invalid email or password'}), 401

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'GET':
        return render_template('signup.html')
    
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    # Default storage limit (2GB)
    storage_limit = 2 * 1024 * 1024 * 1024
    
    user_id = str(uuid.uuid4())
    password_hash = generate_password_hash(password)
    
    try:
        conn = sqlite3.connect('database.db')
        c = conn.cursor()
        c.execute('''INSERT INTO users 
                     (id, username, email, password, storage_limit) 
                     VALUES (?, ?, ?, ?, ?)''',
                 (user_id, username, email, password_hash, storage_limit))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Account created successfully'})
    except sqlite3.IntegrityError:
        return jsonify({'success': False, 'message': 'Email already exists'}), 400

@app.route('/dashboard')
@login_required
def dashboard():
    return render_template('dashboard.html')

@app.route('/upload', methods=['POST'])
@login_required
def upload_file():
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file provided'}), 400
    
    file = request.files['file']
    file_password = request.form.get('password')
    
    if file.filename == '':
        return jsonify({'success': False, 'message': 'No file selected'}), 400
    
    # Password is required for encryption
    if not file_password:
        return jsonify({'success': False, 'message': 'Password is required to encrypt the file'}), 400
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        file_id = str(uuid.uuid4())
        
        # Generate random salt for this file
        salt = os.urandom(16)
        
        # Derive encryption key from user's password
        encryption_key = derive_key_from_password(file_password, salt)
        
        # Encrypt file with derived key
        f = Fernet(encryption_key)
        
        # Read and encrypt file
        file_data = file.read()
        encrypted_data = f.encrypt(file_data)
        
        # Save encrypted file
        file_path = os.path.join(UPLOAD_FOLDER, file_id)
        with open(file_path, 'wb') as file_obj:
            file_obj.write(encrypted_data)
        
        # Store file info in database (salt only, NOT the key!)
        conn = sqlite3.connect('database.db')
        c = conn.cursor()
        c.execute('''INSERT INTO files (id, user_id, filename, salt, size)
                     VALUES (?, ?, ?, ?, ?)''',
                 (file_id, session['user_id'], filename, 
                  base64.b64encode(salt).decode(), len(file_data)))
        
        # Update user storage
        c.execute('''UPDATE users SET storage_used = storage_used + ?
                     WHERE id = ?''', (len(file_data), session['user_id']))
        conn.commit()
        conn.close()
        
        share_link = url_for('download_file', file_id=file_id, _external=True)
        return jsonify({
            'success': True,
            'filename': filename,
            'shareLink': share_link,
            'message': 'File encrypted and uploaded successfully. Remember your password - it cannot be recovered!'
        })
    
    return jsonify({'success': False, 'message': 'Invalid file type'}), 400

@app.route('/download/<file_id>', methods=['GET', 'POST'])
def download_file(file_id):
    if request.method == 'GET':
        return render_template('download.html', file_id=file_id)
    
    # Password is required to decrypt
    file_password = request.form.get('password')
    
    if not file_password:
        return jsonify({'success': False, 'message': 'Password is required to decrypt the file'}), 400
    
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    file_info = c.execute('SELECT * FROM files WHERE id = ?', (file_id,)).fetchone()
    conn.close()
    
    if not file_info:
        return jsonify({'success': False, 'message': 'File not found'}), 404
    
    try:
        # Get salt from database
        salt = base64.b64decode(file_info[3])
        
        # Derive the encryption key from password + salt
        encryption_key = derive_key_from_password(file_password, salt)
        
        # Read encrypted file
        with open(os.path.join(UPLOAD_FOLDER, file_id), 'rb') as f:
            encrypted_data = f.read()
        
        # Try to decrypt with derived key
        fernet = Fernet(encryption_key)
        decrypted_data = fernet.decrypt(encrypted_data)
        
        return jsonify({
            'success': True,
            'filename': file_info[2],
            'data': base64.b64encode(decrypted_data).decode()
        })
    except Exception as e:
        # Decryption failed - wrong password or corrupted file
        return jsonify({'success': False, 'message': 'Incorrect password or file is corrupted'}), 400

@app.route('/settings')
@login_required
def settings():
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    user = c.execute('SELECT * FROM users WHERE id = ?', (session['user_id'],)).fetchone()
    conn.close()
    
    return render_template('settings.html', user={
        'username': user[1],
        'email': user[2],
        'storage_used': user[4],
        'storage_limit': user[5]
    })

@app.route('/api/settings/profile', methods=['POST'])
@login_required
def update_profile():
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    
    try:
        conn = sqlite3.connect('database.db')
        c = conn.cursor()
        c.execute('UPDATE users SET username = ?, email = ? WHERE id = ?',
                 (username, email, session['user_id']))
        conn.commit()
        conn.close()
        return jsonify({'success': True})
    except sqlite3.IntegrityError:
        return jsonify({'success': False, 'message': 'Email already exists'})

@app.route('/api/settings/password', methods=['POST'])
@login_required
def change_password():
    data = request.get_json()
    current_password = data.get('currentPassword')
    new_password = data.get('newPassword')
    
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    user = c.execute('SELECT password FROM users WHERE id = ?', (session['user_id'],)).fetchone()
    
    if not check_password_hash(user[0], current_password):
        conn.close()
        return jsonify({'success': False, 'message': 'Current password is incorrect'})
    
    password_hash = generate_password_hash(new_password)
    c.execute('UPDATE users SET password = ? WHERE id = ?',
             (password_hash, session['user_id']))
    conn.commit()
    conn.close()
    
    return jsonify({'success': True})

@app.route('/logout', methods=['POST'])
@login_required
def logout():
    session.clear()
    return redirect(url_for('login'))

@app.route('/api/settings/delete-account', methods=['POST'])
@login_required
def delete_account():
    try:
        conn = sqlite3.connect('database.db')
        c = conn.cursor()
        
        # Get all files for the user
        files = c.execute('SELECT id FROM files WHERE user_id = ?', (session['user_id'],)).fetchall()
        
        # Delete physical files
        for file_id in files:
            file_path = os.path.join(UPLOAD_FOLDER, file_id[0])
            if os.path.exists(file_path):
                os.remove(file_path)
        
        # Delete from database
        c.execute('DELETE FROM files WHERE user_id = ?', (session['user_id'],))
        c.execute('DELETE FROM users WHERE id = ?', (session['user_id'],))
        conn.commit()
        conn.close()
        
        session.clear()
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/files')
@login_required
def files():
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    files = c.execute('''SELECT id, filename, size, created_at 
                         FROM files WHERE user_id = ?
                         ORDER BY created_at DESC''', 
                      (session['user_id'],)).fetchall()
    conn.close()
    
    return render_template('files.html', files=[{
        'id': f[0],
        'filename': f[1],
        'size': f[2],
        'created_at': datetime.strptime(f[3], '%Y-%m-%d %H:%M:%S')
    } for f in files])

@app.route('/api/files/<file_id>', methods=['DELETE'])
@login_required
def delete_file(file_id):
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    
    # Check if file belongs to user
    file = c.execute('''SELECT size FROM files 
                        WHERE id = ? AND user_id = ?''',
                     (file_id, session['user_id'])).fetchone()
    
    if not file:
        conn.close()
        return jsonify({'success': False, 'message': 'File not found'}), 404
    
    # Delete physical file
    file_path = os.path.join(UPLOAD_FOLDER, file_id)
    if os.path.exists(file_path):
        os.remove(file_path)
    
    # Update storage usage
    c.execute('''UPDATE users SET storage_used = storage_used - ?
                 WHERE id = ?''', (file[0], session['user_id']))
    
    # Delete from database
    c.execute('DELETE FROM files WHERE id = ?', (file_id,))
    conn.commit()
    conn.close()
    
    return jsonify({'success': True})

@app.route('/api/files/<file_id>/share', methods=['POST'])
@login_required
def share_file(file_id):
    # Generate share link
    share_link = url_for('download_file', file_id=file_id, _external=True)
    return jsonify({'success': True, 'shareLink': share_link})

@app.route('/receive')
@login_required
def receive():
    return render_template('receive.html')

@app.route('/api/files/search')
@login_required
def search_files():
    query = request.args.get('q', '').lower()
    
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    files = c.execute('''SELECT id, filename, size, created_at 
                         FROM files 
                         WHERE user_id = ? AND LOWER(filename) LIKE ?
                         ORDER BY created_at DESC''', 
                      (session['user_id'], f'%{query}%')).fetchall()
    conn.close()
    
    return jsonify([{
        'id': f[0],
        'filename': f[1],
        'size': f[2],
        'created_at': f[3]
    } for f in files])

@app.route('/api/files/stats')
@login_required
def file_stats():
    conn = sqlite3.connect('database.db')
    c = conn.cursor()
    
    # Get total files and storage used
    stats = c.execute('''SELECT COUNT(*) as total_files, 
                         SUM(size) as total_size,
                         (SELECT storage_limit FROM users WHERE id = ?) as storage_limit
                         FROM files WHERE user_id = ?''',
                      (session['user_id'], session['user_id'])).fetchone()
    
    conn.close()
    
    return jsonify({
        'total_files': stats[0],
        'storage_used': stats[1] or 0,
        'storage_limit': stats[2],
        'storage_percent': ((stats[1] or 0) / stats[2]) * 100
    })

if __name__ == '__main__':
    app.run(debug=True) 