import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ISubheading {
  _id: Types.ObjectId;
  title: string;
  order: number;
}

export interface IChapter {
  _id: Types.ObjectId;
  title: string;
  order: number;
  subheadings: ISubheading[];
}

export interface ITopic extends Document {
  userId: Types.ObjectId;
  title: string;
  order: number;
  chapters: IChapter[];
  createdAt: Date;
  updatedAt: Date;
}

const SubheadingSchema = new Schema<ISubheading>(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    order: { type: Number, required: true },
  },
  { _id: true }
);

const ChapterSchema = new Schema<IChapter>(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    order: { type: Number, required: true },
    subheadings: { type: [SubheadingSchema], default: [] },
  },
  { _id: true }
);

const TopicSchema = new Schema<ITopic>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Topic heading is required"],
      trim: true,
      maxlength: 150,
    },
    order: {
      type: Number,
      required: true,
    },
    chapters: {
      type: [ChapterSchema],
      default: [],
    },
  },
  { timestamps: true }
);

TopicSchema.index({ userId: 1, order: 1 });

export const Topic: Model<ITopic> =
  mongoose.models.Topic || mongoose.model<ITopic>("Topic", TopicSchema);
