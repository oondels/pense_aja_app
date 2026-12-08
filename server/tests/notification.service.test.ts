import { afterEach, describe, expect, it, vi } from "vitest";
import axios, { AxiosError } from "axios";

vi.hoisted(() => {
  process.env.JWT_SECRET = "test_secret";
});

import dotenv from "../src/config/dotenv";
import logger from "../src/utils/logger";
import { NotificationService } from "../src/services/notification.service";

const samplePayload = {
  to: "colaborador@grupodass.com.br",
  subject: "Aplicativo Pense Aja",
  title: "Novo Pense Aja",
  message: "Mensagem de teste",
  application: "Pense e Aja",
  link: "http://localhost:5173/pense-aja/1",
};

describe("NotificationService.sendNotification", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    dotenv.NOTIFICATION_API = "";
    dotenv.NOTIFICATION_API_KEY = "";
  });

  it("ignores sending when NOTIFICATION_API is empty", async () => {
    dotenv.NOTIFICATION_API = "   ";
    const postSpy = vi.spyOn(axios, "post");
    const warnSpy = vi.spyOn(logger, "warn").mockImplementation(() => {});

    await NotificationService.sendNotification(samplePayload);

    expect(postSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("posts with timeout 5000 and strips trailing slashes from baseUrl", async () => {
    dotenv.NOTIFICATION_API = "http://notification-service:6752///";
    dotenv.NOTIFICATION_API_KEY = "secret-key";
    const postSpy = vi.spyOn(axios, "post").mockResolvedValue({ status: 202 });

    await NotificationService.sendNotification(samplePayload);

    expect(postSpy).toHaveBeenCalledWith(
      "http://notification-service:6752/notification/",
      samplePayload,
      {
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "secret-key",
        },
        timeout: 5000,
      }
    );
  });

  it("sanitizes AxiosError logs without exposing x-api-key or recipient email", async () => {
    dotenv.NOTIFICATION_API = "http://notification-service:6752";
    dotenv.NOTIFICATION_API_KEY = "super-secret-api-key";

    const axiosError = new AxiosError(
      "connect ECONNREFUSED 10.100.1.43:6752",
      "ECONNREFUSED",
      {
        headers: {
          "x-api-key": "super-secret-api-key",
        } as any,
        data: JSON.stringify(samplePayload),
      } as any
    );

    vi.spyOn(axios, "post").mockRejectedValue(axiosError);
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});

    await NotificationService.sendNotification(samplePayload);

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const loggedMessage = String(errorSpy.mock.calls[0][1]);
    expect(loggedMessage).toContain("ECONNREFUSED");
    expect(loggedMessage).not.toContain("super-secret-api-key");
    expect(loggedMessage).not.toContain("colaborador@grupodass.com.br");
  });
});
