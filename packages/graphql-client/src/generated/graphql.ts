/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
export type CompleteOnboardingInput = {
  clubIds: Array<string | number>;
  displayName: string;
  level: PlayerLevel;
  /** First day of a month, not in the future. */
  playingSince: string;
  preferredSide: PreferredSide;
  tournamentExperience: TournamentExperience;
};

/** Declared by the player, lowest to highest (D-065). */
export type PlayerLevel =
  | 'A'
  | 'B2_B1'
  | 'C1_B3'
  | 'C3_C2'
  | 'D';

export type PreferredSide =
  | 'BOTH'
  | 'LEFT'
  | 'RIGHT';

export type TournamentExperience =
  | 'A_FEW_TIMES'
  | 'NEVER'
  | 'REGULARLY';

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { me: { id: string, onboardingCompleted: boolean, profile: { id: string, displayName: string } } };

export type ClubsQueryVariables = Exact<{ [key: string]: never; }>;


export type ClubsQuery = { clubs: Array<{ id: string, name: string, city: string, address: string | null }> };

export type CompleteOnboardingMutationVariables = Exact<{
  input: CompleteOnboardingInput;
}>;


export type CompleteOnboardingMutation = { completeOnboarding: { id: string, onboardingCompleted: boolean } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}

export const MeDocument = new TypedDocumentString(`
    query Me {
  me {
    id
    onboardingCompleted
    profile {
      id
      displayName
    }
  }
}
    `) as unknown as TypedDocumentString<MeQuery, MeQueryVariables>;
export const ClubsDocument = new TypedDocumentString(`
    query Clubs {
  clubs {
    id
    name
    city
    address
  }
}
    `) as unknown as TypedDocumentString<ClubsQuery, ClubsQueryVariables>;
export const CompleteOnboardingDocument = new TypedDocumentString(`
    mutation CompleteOnboarding($input: CompleteOnboardingInput!) {
  completeOnboarding(input: $input) {
    id
    onboardingCompleted
  }
}
    `) as unknown as TypedDocumentString<CompleteOnboardingMutation, CompleteOnboardingMutationVariables>;