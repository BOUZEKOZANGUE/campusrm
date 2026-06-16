'use strict';

const mongoose = require('mongoose');

/**
 * User schema — single collection, role-based (discriminator-friendly).
 * _id serves as userId. Passwords are stored pre-hashed (bcrypt) via passwordHash.
 */
const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },
    role: {
      type: String,
      enum: ['STUDENT', 'FACULTY', 'STAFF', 'ADMIN', 'LIBRARIAN', 'LAB_MANAGER', 'EQUIPMENT_MANAGER', 'BUS_MANAGER'],
      default: 'STUDENT',
    },
    /** New accounts start pending; an admin must approve before login is allowed. */
    isActive: {
      type: Boolean,
      default: false,
    },
    department: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    equipmentRestricted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/** Virtual: expose _id as userId for clarity in responses */
userSchema.virtual('userId').get(function () {
  return this._id;
});

/** Remove passwordHash from JSON output */
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
