from flask import Flask, render_template, request, jsonify
import ctypes
import os

#Loading my compiled C++ lib
lib = ctypes.CDLL(os.path.abspath("libpwanalyzer.so"))
lib.check_pw_valid.argtypes = [ctypes.c_char_p]
lib.check_pw_valid.restype = ctypes.c_bool
lib.pw_strength_score.argtypes = [ctypes.c_char_p]
lib.pw_strength_score.restype = ctypes.c_int

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/analyze', methods = ['POST'])
def analyze():
    data = request.get_json(silent=True)
    if not data or 'password' not in data:
        return jsonify({"error": "Password field is required."}), 400

    password = data.get('password')
    if not isinstance(password, str) or not password:
        return jsonify({"error": "Password must be a non-empty string."}), 400

    pw = password.encode('utf-8')

    valid = lib.check_pw_valid(pw)
    score = lib.pw_strength_score(pw)

    return jsonify({
        "valid":valid, "score": score
    })

if __name__ == "__main__":
    app.run(debug = True) 
