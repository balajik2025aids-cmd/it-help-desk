const mongoose = require('mongoose');

const TICKET_CATEGORIES = [
  'Network',
  'Hardware',
  'Software',
  'Account & Access',
  'Email & Browser',
  'OS & Performance',
  'Other'
];

const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const ticketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      trim: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required']
    },
    userName: {
      type: String,
      required: [true, 'User name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
    },
    issueTitle: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [3, 'Issue title must be at least 3 characters'],
      maxlength: [200, 'Issue title cannot exceed 200 characters']
    },
    issueDescription: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      minlength: [10, 'Issue description must be at least 10 characters'],
      maxlength: [3000, 'Issue description cannot exceed 3000 characters']
    },
    category: {
      type: String,
      enum: {
        values: TICKET_CATEGORIES,
        message: 'Invalid ticket category'
      },
      default: 'Other'
    },
    priority: {
      type: String,
      enum: {
        values: TICKET_PRIORITIES,
        message: 'Priority must be Low, Medium, High, or Critical'
      },
      default: 'Medium'
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    status: {
      type: String,
      enum: {
        values: TICKET_STATUSES,
        message: 'Status must be Open, In Progress, Resolved, or Closed'
      },
      default: 'Open'
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

ticketSchema.pre('validate', function () {
  if (!this.ticketId) {
    const randomPart = Math.floor(100000 + Math.random() * 900000);
    this.ticketId = `TKT-${randomPart}`;
  }
});

module.exports = mongoose.model('Ticket', ticketSchema);
module.exports.TICKET_CATEGORIES = TICKET_CATEGORIES;
module.exports.TICKET_PRIORITIES = TICKET_PRIORITIES;
module.exports.TICKET_STATUSES = TICKET_STATUSES;
