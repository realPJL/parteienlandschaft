import { z } from "zod";
import { AXIS_MAX, AXIS_MIN } from "@/config/axes";
import { PARTY_IDS } from "@/config/parties";
import { ENUMS } from "@/config/profile";

const coord = z.number().min(AXIS_MIN).max(AXIS_MAX);
const optEnum = (v: [string, ...string[]]) => z.enum(v).nullable().optional();

export const submissionSchema = z.object({
  ratings: z
    .array(z.object({ party: z.enum(PARTY_IDS), econ: coord, social: coord }))
    .min(1, "Bitte mindestens eine Partei einordnen.")
    .refine((r) => new Set(r.map((x) => x.party)).size === r.length, "Doppelte Partei"),
  self: z.object({ econ: coord, social: coord }).nullable().optional(),
  profile: z.object({
    age_group: optEnum(ENUMS.age_group),
    state: optEnum(ENUMS.state),
    area: optEnum(ENUMS.area),
    gender: optEnum(ENUMS.gender),
    last_vote: optEnum(ENUMS.last_vote),
    interest: z.number().int().min(1).max(5).nullable().optional(),
  }),
  website: z.string().max(0).optional(), // Honeypot – muss leer bleiben
  ticket: z.string().max(64).nullish(), // Start-Ticket für die Ausfülldauer
});

export type Submission = z.infer<typeof submissionSchema>;

/** Ergänzung einer eigenen Abgabe um die optionalen Zusatzachsen */
const optCoord = coord.nullable().optional();
export const extendSchema = z.object({
  token: z.string().regex(/^[0-9a-f]{64}$/),
  ratings: z
    .array(z.object({ party: z.enum(PARTY_IDS), climate: optCoord, europe: optCoord, migration: optCoord }))
    .max(PARTY_IDS.length)
    .refine((r) => new Set(r.map((x) => x.party)).size === r.length, "Doppelte Partei"),
  self: z.object({ climate: optCoord, europe: optCoord, migration: optCoord }).nullable().optional(),
});
export type Extension = z.infer<typeof extendSchema>;
