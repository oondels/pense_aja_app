import axios from "axios";
import dotenv from "../config/dotenv";
import { initializeDatabase } from "../config/database";
import EmailEntity from "../models/Email";
import { NotificationPayload } from "../types/Notification";
import { CustomError } from "../types/CustomError";
import { DassOffice } from "../types/contracts";
import logger from "../utils/logger";

export const NotificationService = {
  async sendNotification(payload: NotificationPayload) {
    const baseUrl = dotenv.NOTIFICATION_API.trim().replace(/\/+$/, "");
    if (!baseUrl) {
      logger.warn(
        "NotificationService",
        "NOTIFICATION_API não configurada; envio ignorado."
      );
      return;
    }

    try {
      await axios.post(`${baseUrl}/notification/`, payload, {
        headers: {
          "Content-Type": "application/json",
          "x-api-key": dotenv.NOTIFICATION_API_KEY,
        },
        timeout: 5000,
      });
    } catch (error: unknown) {
      const code = axios.isAxiosError(error) ? error.code : undefined;
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;
      const message =
        error instanceof Error ? error.message : "Erro desconhecido";
      logger.error(
        "NotificationService",
        `Falha ao enviar notificação (code=${code ?? "unknown"}, status=${
          status ?? "none"
        }): ${message}`
      );
      return;
    }
  },

  async isNotificationEnabled(
    registration: string | number,
    dassOffice: DassOffice
  ): Promise<boolean> {
    try {
      const dataSource = await initializeDatabase();
      const result = await dataSource
        .getRepository(EmailEntity)
        .createQueryBuilder("email")
        .select("email.authorized_notifications_apps", "notification_enabled")
        .where("email.matricula = :registration", {
          registration: String(registration),
        })
        .andWhere("email.unidade_dass = :dassOffice", { dassOffice })
        .andWhere(`email.authorized_notifications_apps @> '["pense_aja"]'::jsonb`)
        .getRawOne<{ notification_enabled?: unknown }>();

      return Boolean(result?.notification_enabled);
    } catch (error) {
      const errorMessage =
        error instanceof CustomError
          ? error.message
          : "Erro Interno no servidor!";
      console.error("Error checking notification enabled:", errorMessage);
      return false;
    }
  },
};
