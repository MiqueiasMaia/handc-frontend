/**
 * Clinical lookup codes, kept as the numbers the legacy database and the
 * analysis scripts use (`gender_id`, `dexterity_id`, ...). Their labels are
 * therapist-facing text and live in the frontend's translation layer.
 */
export const GENDER_CODES = [1, 2, 3] as const;
/** 1 right-handed, 2 left-handed, 3 ambidextrous, 4 other. */
export const DEXTERITY_CODES = [1, 2, 3, 4] as const;
/** 1 not literate ... 7 higher education complete. */
export const EDUCATION_CODES = [1, 2, 3, 4, 5, 6, 7] as const;
/** 1 none, 2 minimal HE, 3 HE grade 1, 4 grade 2, 5 grade 3, 6 grade 4, 8 not identified. */
export const ENCEPHALOPATHY_CODES = [1, 2, 3, 4, 5, 6, 8] as const;
/** 1 none, 2 hepatitis, 3 alcoholism, 4 hepatitis + alcoholism, 5 other. */
export const CAUSE_CODES = [1, 2, 3, 4, 5] as const;

/** A gender code. */
export type GenderCode = (typeof GENDER_CODES)[number];
/** A dexterity code. */
export type DexterityCode = (typeof DEXTERITY_CODES)[number];
/** An education code. */
export type EducationCode = (typeof EDUCATION_CODES)[number];
/** An encephalopathy code; the class the models predict. */
export type EncephalopathyCode = (typeof ENCEPHALOPATHY_CODES)[number];
/** A cirrhosis cause code. */
export type CauseCode = (typeof CAUSE_CODES)[number];
