/* eslint-disable */
import * as types from './graphql.js';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "query Me {\n  me {\n    id\n    onboardingCompleted\n    profile {\n      id\n      displayName\n    }\n  }\n}": typeof types.MeDocument,
    "query Clubs {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n}\n\nmutation CompleteOnboarding($input: CompleteOnboardingInput!) {\n  completeOnboarding(input: $input) {\n    id\n    onboardingCompleted\n  }\n}": typeof types.ClubsDocument,
};
const documents: Documents = {
    "query Me {\n  me {\n    id\n    onboardingCompleted\n    profile {\n      id\n      displayName\n    }\n  }\n}": types.MeDocument,
    "query Clubs {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n}\n\nmutation CompleteOnboarding($input: CompleteOnboardingInput!) {\n  completeOnboarding(input: $input) {\n    id\n    onboardingCompleted\n  }\n}": types.ClubsDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query Me {\n  me {\n    id\n    onboardingCompleted\n    profile {\n      id\n      displayName\n    }\n  }\n}"): typeof import('./graphql.js').MeDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query Clubs {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n}\n\nmutation CompleteOnboarding($input: CompleteOnboardingInput!) {\n  completeOnboarding(input: $input) {\n    id\n    onboardingCompleted\n  }\n}"): typeof import('./graphql.js').ClubsDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
