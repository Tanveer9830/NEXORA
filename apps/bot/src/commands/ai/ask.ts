import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../../types/command.js";
import { AIServiceError, askAI } from "../../services/aiService.js";

const data = new SlashCommandBuilder()
  .setName("ask")
  .setDescription("Ask NEXORA's AI assistant one private question.")
  .addStringOption(option => option.setName("question").setDescription("What would you like to ask?").setMaxLength(1800).setRequired(true));

const command: Command = {
  data,
  description: "One-off private AI question without saved chat history.",
  access: "public",
  async execute(interaction, context) {
    if (!interaction.inCachedGuild()) {
      await interaction.reply({ content: "Use /ask inside a server where NEXORA is present.", ephemeral: true });
      return;
    }
    await interaction.deferReply({ ephemeral: true });
    try {
      const answer = await askAI(context, {
        guildId: interaction.guildId,
        guildName: interaction.guild.name,
        userId: interaction.user.id,
        prompt: interaction.options.getString("question", true),
        remember: false
      });
      await interaction.editReply({ content: answer, allowedMentions: { parse: [] } });
    } catch (error) {
      if (error instanceof AIServiceError) {
        await interaction.editReply({ content: error.message });
        return;
      }
      context.logger.error({ err: error, guildId: interaction.guildId, userId: interaction.user.id }, "NEXORA /ask failed");
      await interaction.editReply({ content: "NEXORA AI could not complete that request. Check server AI settings and try again." });
    }
  }
};
export default command;
