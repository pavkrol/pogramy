import type { Resolvers } from "./generated/resolvers-types.js";
import { DateScalar, DateTimeScalar, LocalTimeScalar } from "./scalars.js";

export const resolvers: Resolvers = {
  DateTime: DateTimeScalar,
  Date: DateScalar,
  LocalTime: LocalTimeScalar,
};
