from io import BytesIO
from flask import Flask, request, send_file, jsonify
from werkzeug.utils import secure_filename
from pillow_heif import register_heif_opener
from PIL import Image
from flask_cors import CORS

# Enable HEIF/HEIC support in Pillow
register_heif_opener()

app = Flask(__name__)
 # Allow cross-origin requests to the convert endpoint (adjust origins as needed)
CORS(app, resources={r"/convert": {"origins": "*"}})

ALLOWED_EXTENSIONS = {"heic", "heif"}


def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route("/health", methods=["GET"])  # simple health check
def health():
    return jsonify({"status": "ok"})


@app.route("/convert", methods=["POST"])
def convert_heic_to_jpg():
    # Expect multipart/form-data with field name 'file'
    if "file" not in request.files:
        return jsonify({"error": "No file part in the request. Use form field 'file'."}), 400

    file = request.files["file"]

    if file.filename == "":
        return jsonify({"error": "No file selected."}), 400

    if not allowed_file(file.filename):
        return jsonify({"error": "Unsupported file type. Please upload a .heic/.heif file."}), 400

    try:
        # Open the uploaded HEIC/HEIF image via Pillow (after registering opener)
        img = Image.open(file.stream)

        # Convert to RGB to ensure compatibility for JPEG
        if img.mode in ("RGBA", "P", "LA"):
            img = img.convert("RGB")
        elif img.mode != "RGB":
            img = img.convert("RGB")

        # Save as JPEG into an in-memory buffer
        buf = BytesIO()
        img.save(buf, format="JPEG", quality=90, optimize=True)
        buf.seek(0)

        # Derive download filename
        base = secure_filename(file.filename.rsplit(".", 1)[0]) or "converted"
        out_name = f"{base}.jpg"

        return send_file(
            buf,
            mimetype="image/jpeg",
            as_attachment=True,
            download_name=out_name,
        )
    except Exception as e:
        return jsonify({"error": f"Conversion failed: {str(e)}"}), 500


if __name__ == "__main__":
    # Default to port 5000
    app.run(host="0.0.0.0", port=5000, debug=True)
