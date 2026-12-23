import { model, Schema, type InferSchemaType } from 'mongoose';

export const activityTypes = [
  'created',
  'updated',
  'status_changed',
  'priority_changed',
  'assigned',
  'comment'
] as const;

export type ActivityType = (typeof activityTypes)[number];

const activitySchema = new Schema(
  {
    ticket: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: activityTypes, required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    from: { type: String, default: null },
    to: { type: String, default: null }
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

activitySchema.index({ ticket: 1, createdAt: 1 });

export type ActivityDocument = InferSchemaType<typeof activitySchema>;
export const Activity = model('Activity', activitySchema);
