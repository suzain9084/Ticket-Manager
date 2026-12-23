import { model, Schema, type InferSchemaType } from 'mongoose';

export const ticketPriorities = ['low', 'medium', 'high', 'urgent'] as const;
export const ticketStatuses = ['open', 'in_progress', 'resolved', 'closed'] as const;

const ticketSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    category: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    priority: { type: String, enum: ticketPriorities, required: true, default: 'medium' },
    status: { type: String, enum: ticketStatuses, required: true, default: 'open' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true, versionKey: false }
);

export type TicketDocument = InferSchemaType<typeof ticketSchema>;
export const Ticket = model('Ticket', ticketSchema);
