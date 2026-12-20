import JobApplication from '../models/JobApplication.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/apiResponse.js';
import { buildApplicationQuery, COLLATION } from '../utils/applicationQuery.js';
import { omitUndefined } from '../utils/object.js';

// Loads an application only if it belongs to the requesting user.
// Another user's record returns 404, so its existence is not revealed.
const findOwnedApplication = async (userId, applicationId) => {
  const application = await JobApplication.findOne({ _id: applicationId, userId });

  if (!application) {
    throw new ApiError(404, 'Application not found', 'NOT_FOUND');
  }

  return application;
};

export const createApplication = asyncHandler(async (req, res) => {
  const application = await JobApplication.create({
    ...omitUndefined(req.validated.body),
    userId: req.user._id,
  });

  return sendSuccess(res, 201, 'Application created successfully', { application });
});

export const listApplications = asyncHandler(async (req, res) => {
  const { filter, sort, skip, limit } = buildApplicationQuery(req.user._id, req.validated.query);

  const [applications, total] = await Promise.all([
    JobApplication.find(filter).sort(sort).collation(COLLATION).skip(skip).limit(limit),
    JobApplication.countDocuments(filter).collation(COLLATION),
  ]);

  return sendPaginated(res, 'Applications fetched successfully', applications, {
    page: req.validated.query.page,
    limit,
    total,
  });
});

export const getApplication = asyncHandler(async (req, res) => {
  const application = await findOwnedApplication(req.user._id, req.validated.params.id);
  return sendSuccess(res, 200, 'Application fetched successfully', { application });
});

// PUT accepts a partial body and merges it into the stored record.
export const updateApplication = asyncHandler(async (req, res) => {
  const application = await findOwnedApplication(req.user._id, req.validated.params.id);

  application.set(omitUndefined(req.validated.body));
  await application.save();

  return sendSuccess(res, 200, 'Application updated successfully', { application });
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const application = await findOwnedApplication(req.user._id, req.validated.params.id);
  await application.deleteOne();

  return sendSuccess(res, 200, 'Application deleted successfully', { id: application._id });
});
