export class PlannerOnlyError extends Error {
  constructor(message = "Only Planners can perform this action") {
    super(message);
    this.name = "PlannerOnlyError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "You cannot perform this action") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "Resource not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class MalformedActivityError extends Error {
  constructor(activityId: string) {
    super(
      `Activity ${activityId} is malformed: its document is not nested under a stop`,
    );
    this.name = "MalformedActivityError";
  }
}

export class NotTripMemberError extends Error {
  constructor(message = "Only trip members can perform this action") {
    super(message);
    this.name = "NotTripMemberError";
  }
}

/** A request the service refuses as invalid; routes map it to 400. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
