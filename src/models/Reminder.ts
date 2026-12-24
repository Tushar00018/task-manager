import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IReminder extends Document {
  userId: Types.ObjectId;
  key: string;
  value: string;
  status: "pending" | "done";
  priority: "low" | "medium" | "high";
  effort: "quick" | "medium" | "deep";
  dueDate?: string; // YYYY-MM-DD
  pinnedDate?: string; // YYYY-MM-DD (Today's Top 3)
  snoozeCount: number;
  recurrence: "none" | "daily" | "weekly";
  completedCount: number;
  lastCompletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ReminderSchema = new Schema<IReminder>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    key: {
      type: String,
      required: [true, "Reminder key is required"],
      trim: true,
      maxlength: [40, "Key must be at most 40 characters"],
    },
    value: {
      type: String,
      required: [true, "Reminder description is required"],
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ["pending", "done"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    effort: {
      type: String,
      enum: ["quick", "medium", "deep"],
      default: "medium",
    },
    dueDate: {
      type: String,
      default: "",
    },
    pinnedDate: {
      type: String,
      default: "",
    },
    snoozeCount: {
      type: Number,
      default: 0,
    },
    recurrence: {
      type: String,
      enum: ["none", "daily", "weekly"],
      default: "none",
    },
    completedCount: {
      type: Number,
      default: 0,
    },
    lastCompletedAt: {
      type: Date,
      required: false,
    },
  },
  { timestamps: true }
);

ReminderSchema.index({ userId: 1, status: 1, dueDate: 1, createdAt: -1 });

export const Reminder: Model<IReminder> =
  mongoose.models.Reminder ||
  mongoose.model<IReminder>("Reminder", ReminderSchema);
