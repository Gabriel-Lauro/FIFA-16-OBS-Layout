import { z } from "zod";

export const nickSchema = z
  .string()
  .transform((s) => s.normalize("NFC").trim().replace(/\s+/g, " "))
  .refine((s) => /^[\p{L}\p{N} _.-]{2,13}$/u.test(s), "Apelido: 2 a 13 caracteres, com letras, números, espaço, ponto, _ ou -")
  .refine((s) => !/^bot\b/i.test(s), "Apelidos que começam com “Bot” são dos robôs");
