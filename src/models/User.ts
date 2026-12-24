import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  ntfyTopic?: string;
  alertEnabled?: boolean;
  alertTimezone?: string;
  lastAlertSentDate?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    ntfyTopic: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },
    alertEnabled: {
      type: Boolean,
      default: false,
    },
    alertTimezone: {
      type: String,
      default: "Asia/Kolkata",
      trim: true,
    },
    lastAlertSentDate: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
