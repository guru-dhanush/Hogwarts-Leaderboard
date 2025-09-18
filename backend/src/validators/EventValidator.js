const Joi = require('joi');

class EventValidator {
    constructor() {
        this.validCategories = ['Gryff', 'Slyth', 'Raven', 'Huff'];

        this.eventSchema = Joi.object({
            id: Joi.string().uuid().required(),
            category: Joi.string().valid(...this.validCategories).required(),
            points: Joi.number().integer().min(1).max(1000).required(),
            timestamp: Joi.string().isoDate().required()
        });
    }

    /**
     * Validate a single event
     */
    validateEvent(eventData) {
        const { error, value } = this.eventSchema.validate(eventData, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            const errorMessage = error.details.map(detail => detail.message).join(', ');
            throw new ValidationError(`Event validation failed: ${errorMessage}`, error.details);
        }

        // Additional business logic validation
        this.validateTimestamp(value.timestamp);

        return value;
    }

    /**
     * Validate timestamp is not too far in the future or past
     */
    validateTimestamp(timestamp) {
        const eventTime = new Date(timestamp);
        const now = new Date();
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const oneMinuteFromNow = new Date(now.getTime() + 60 * 1000);

        if (eventTime < oneHourAgo) {
            throw new ValidationError('Event timestamp cannot be more than 1 hour in the past');
        }

        if (eventTime > oneMinuteFromNow) {
            throw new ValidationError('Event timestamp cannot be more than 1 minute in the future');
        }
    }

    /**
     * Validate time window parameter
     */
    validateTimeWindow(timeWindow) {
        const validTimeWindows = ['5m', '1h', '24h', 'all'];

        if (!timeWindow) {
            return 'all'; // default
        }

        const normalized = timeWindow.toLowerCase().replace(/\s/g, '');

        if (!validTimeWindows.includes(normalized)) {
            throw new ValidationError(
                `Invalid time window: ${timeWindow}. Valid options: ${validTimeWindows.join(', ')}`
            );
        }

        return normalized;
    }
}

/**
 * Custom validation error class
 */
class ValidationError extends Error {
    constructor(message, details = null) {
        super(message);
        this.name = 'ValidationError';
        this.details = details;
        this.statusCode = 400;
    }
}

module.exports = EventValidator;
module.exports.ValidationError = ValidationError;