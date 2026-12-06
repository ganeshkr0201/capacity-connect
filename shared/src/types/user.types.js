/**
 * @typedef {Object} Qualification
 * @property {string} degree
 * @property {string} institution
 * @property {number} year
 */

/**
 * @typedef {Object} WorkExperience
 * @property {string} title
 * @property {string} organization
 * @property {number} startYear
 * @property {number} [endYear]
 * @property {boolean} [current]
 */

/**
 * @typedef {Object} UserProfile
 * @property {string} [phone]
 * @property {string} [bio]
 * @property {string} [organization]
 * @property {string} [designation]
 * @property {string} [avatar]
 * @property {Qualification[]} [qualifications]
 * @property {WorkExperience[]} [workExperience]
 * @property {string[]} [skills]
 * @property {string[]} [interests]
 */

/**
 * @typedef {Object} UserPublic
 * @property {string} id
 * @property {string} email
 * @property {string} firstName
 * @property {string} lastName
 * @property {string} role
 * @property {string} status
 * @property {boolean} emailVerified
 * @property {UserProfile} [profile]
 * @property {string} createdAt
 * @property {string} updatedAt
 */

export {};

