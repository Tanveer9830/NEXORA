import type { Client,Collection } from "discord.js";
import type { PrismaClient } from "@prisma/client";
import type Redis from "ioredis";
import type { Logger } from "pino";
import type { Command } from "./command.js";
export interface BotContext {client:Client;commands:Collection<string,Command>;db:PrismaClient;redis:Redis;logger:Logger;}
