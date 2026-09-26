import tokens from "@pogramy/tokens/tokens.json";
import { createCn } from "cn/config";

// Token type styles (text-body, text-title-1, …) are font sizes, not colours.
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        { text: tokens.type.groups.flatMap((group) => group.styles.map((style) => style.name)) },
      ],
      shadow: [{ shadow: tokens.shadow.tokens.map((token) => token.name.replace("shadow-", "")) }],
    },
  },
});
