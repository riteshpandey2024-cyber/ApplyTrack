import mongoose from 'mongoose';
import { APPLICATION_STATUSES, JOB_TYPES } from '../utils/constants.js';

const jobApplicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [120, 'Company must be at most 120 characters'],
    },
    position: {
      type: String,
      required: [true, 'Position is required'],
      trim: true,
      maxlength: [120, 'Position must be at most 120 characters'],
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location must be at most 120 characters'],
      default: '',
    },
    jobType: {
      type: String,
      enum: {
        values: JOB_TYPES,
        message: `Job type must be one of: ${JOB_TYPES.join(', ')}`,
      },
      default: 'Full-time',
    },
    salary: {
      type: Number,
      min: [0, 'Salary cannot be negative'],
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
      },
      default: 'Applied',
    },
    applicationDate: {
      type: Date,
      required: [true, 'Application date is required'],
      default: Date.now,
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [2048, 'Job URL must be at most 2048 characters'],
      default: '',
    },
    description: {
      type: String,
      maxlength: [5000, 'Description must be at most 5000 characters'],
      default: '',
    },
    notes: {
      type: String,
      maxlength: [2000, 'Notes must be at most 2000 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

// Every list query starts with userId, so these indexes all lead with it.
jobApplicationSchema.index({ userId: 1, applicationDate: -1 });
jobApplicationSchema.index({ userId: 1, company: 1 }, { collation: { locale: 'en', strength: 2 } });
jobApplicationSchema.index({ userId: 1, status: 1 });
jobApplicationSchema.index({ userId: 1, interviewDate: 1 });

// Interview cannot happen before the application was made. This runs on save,
// so it applies to both create and update.
jobApplicationSchema.pre('validate', function validateInterviewDate() {
  if (this.interviewDate && this.applicationDate && this.interviewDate < this.applicationDate) {
    this.invalidate('interviewDate', 'Interview date cannot be earlier than the application date');
  }
});

jobApplicationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const JobApplication = mongoose.model('JobApplication', jobApplicationSchema);

export default JobApplication;
