const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    password_hash: {
      type: String,
      required: true,
    },
    created_at: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  {
    collection: "users",
    versionKey: false,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name || "",
    email: this.email || "",
    phone: this.phone || "",
    created_at: this.created_at || "",
  };
};

module.exports = mongoose.model("User", userSchema);
