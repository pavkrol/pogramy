import "@testing-library/jest-dom/vitest";

import { i18n } from "@lingui/core";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

// D-104: the Polish source texts are the messages.
i18n.loadAndActivate({ locale: "pl", messages: {} });
