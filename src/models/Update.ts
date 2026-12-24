import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IAutomaticItem {
  topicId: Types.ObjectId;
  topicTitle: string;
  chapterId: Types.ObjectId;
  chapterTitle: string;
  subheadingId?: Types.ObjectId;
  subheadingTitle?: string;
  sequenceOrder: number;
}

export interface IManualItem {
  key: string;
  value: string;
}

export interface IUpdate extends Document {
  userId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  mode: "automatic" | "manual" | "both";
  automaticItems: IAutomaticItem[];
  manualItems: IManualItem[];
  remark: string;
  createdAt: Date;
  updatedAt: Date;
}

const AutomaticItemSchema = new Schema<IAutomaticItem>(
  {
    topicId: { type: Schema.Types.ObjectId, required: true },
    topicTitle: { type: String, required: true, trim: true },
    chapterId: { type: Schema.Types.ObjectId, required: true },
    chapterTitle: { type: String, required: true, trim: true },
    subheadingId: { type: Schema.Types.ObjectId, required: false },
    subheadingTitle: { type: String, required: false, trim: true },
    sequenceOrder: { type: Number, required: true },
  },
  { _id: false }
);

const ManualItemSchema = new Schema<IManualItem>(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      maxlength: [20, "Key must be at most 20 characters"],
    },
    value: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
  },
  { _id: false }
);

const UpdateSchema = new Schema<IUpdate>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    mode: {
      type: String,
      enum: ["automatic", "manual", "both"],
      required: true,
    },
    automaticItems: {
      type: [AutomaticItemSchema],
      default: [],
    },
    manualItems: {
      type: [ManualItemSchema],
      default: [],
    },
    remark: {
      type: String,
      default: "",
      trim: true,
      maxlength: 3000,
    },
  },
  { timestamps: true }
);

// Enforce one update per user per day
UpdateSchema.index({ userId: 1, date: 1 }, { unique: true });

export const Update: Model<IUpdate> =
  mongoose.models.Update || mongoose.model<IUpdate>("Update", UpdateSchema);
