import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Avatar } from "./avatar";

// The avatar is decorative (aria-hidden), so the test reads its elements directly.
const renderAvatar = (src?: string) => {
  const { container } = render(<Avatar src={src} />);
  return {
    photo: () => container.querySelector("img"),
    placeholder: () => container.querySelector(".animate-pulse"),
    silhouette: () => container.querySelector("svg"),
  };
};

describe("Avatar (D-108)", () => {
  it("shows a placeholder until the photo loads, then the photo", () => {
    const avatar = renderAvatar("https://files.example/photo.webp");
    expect(avatar.placeholder()).not.toBeNull();
    expect(avatar.photo()).toHaveClass("opacity-0");

    fireEvent.load(avatar.photo() as HTMLImageElement);

    expect(avatar.placeholder()).toBeNull();
    expect(avatar.photo()).not.toHaveClass("opacity-0");
  });

  it("falls back to the figure when the photo cannot load", () => {
    const avatar = renderAvatar("https://files.example/expired.webp");
    fireEvent.error(avatar.photo() as HTMLImageElement);

    expect(avatar.photo()).toBeNull();
    expect(avatar.silhouette()).not.toBeNull();
  });

  it("shows the figure at once without a photo", () => {
    const avatar = renderAvatar();
    expect(avatar.placeholder()).toBeNull();
    expect(avatar.silhouette()).not.toBeNull();
  });
});
