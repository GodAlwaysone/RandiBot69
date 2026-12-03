const { getPrefix } = global.utils;
const { commands, aliases } = global.GoatBot;

module.exports = {
  config: {
    name: "help",
    aliases: ["h"],
    version: "1.29",
    author: "Toshiro Editz",
    countDown: 5,
    role: 0,

    shortDescription: {
      en: "Explore command usage 📖"
    },

    longDescription: {
      en: "View all commands, filter commands by category, or view command details."
    },

    category: "info",

    guide: {
      en: "{pn}\n{pn} [command]\n{pn} -c <category>"
    },

    priority: 1
  },

  onStart: async function ({ api, message, args, event }) {
    try {
      const { threadID } = event;
      const prefix = getPrefix(threadID) || "!";

      const sendHelp = async text => message.reply(text);

      // ==============================
      // FULL HELP MENU
      // ==============================

      if (args.length === 0) {
        const categories = {};
        const commandList = [];

        for (const [name, command] of commands) {
          if (!command?.config) continue;

          const category = String(
            command.config.category || "uncategorized"
          )
            .toLowerCase()
            .trim();

          const commandName =
            command.config.name || name;

          if (!categories[category]) {
            categories[category] = [];
          }

          categories[category].push(commandName);
          commandList.push(commandName);
        }

        for (const category of Object.keys(categories)) {
          categories[category] = [
            ...new Set(categories[category])
          ].sort((a, b) => a.localeCompare(b));
        }

        const sortedCategories =
          Object.keys(categories).sort();

        const totalCommands = [
          ...new Set(commandList)
        ].length;

        let msg =
          `✨ [ Sexy Luxy69🥵💋 - HELP MENU ] ✨\n\n`;

        for (const category of sortedCategories) {
          const cmds = categories[category];

          msg += `╒══════[ ${category.toUpperCase()} ]\n`;
          msg += `╞》 ${cmds.join(" ♡ ")}\n`;
          msg += `╘══════════════════╛\n`;
        }

        msg += `\n╭‣『 Toshiro Editz 』\n`;
        msg += `├‣ Total Commands: ${totalCommands}\n`;
        msg += `├‣ Categories: ${sortedCategories.length}\n`;
        msg += `├‣ Prefix: ${prefix}\n`;
        msg += `├‣ Admin: Freeza San\n`;
        msg += `╰‣ Type ${prefix}help <command> for details`;

        return sendHelp(msg);
      }

    

      if (
        args[0].toLowerCase().trim() === "-c"
      ) {
        if (!args[1]) {
          return message.reply(
            `🚫 Please specify a category!\n\n` +
            `Example:\n` +
            `${prefix}help -c fun`
          );
        }

        const categoryName = args
          .slice(1)
          .join(" ")
          .toLowerCase()
          .trim();

        const filteredCommands = [];

        for (const [name, command] of commands) {
          if (!command?.config) continue;

          const category = String(
            command.config.category || "uncategorized"
          )
            .toLowerCase()
            .trim();

          if (category === categoryName) {
            const commandName =
              command.config.name || name;

            if (!filteredCommands.includes(commandName)) {
              filteredCommands.push(commandName);
            }
          }
        }

        if (!filteredCommands.length) {
          const availableCategories = [
            ...new Set(
              Array.from(commands.values())
                .filter(cmd => cmd?.config)
                .map(cmd =>
                  String(
                    cmd.config.category ||
                    "uncategorized"
                  )
                    .toLowerCase()
                    .trim()
                )
            )
          ].sort();

          return message.reply(
            `🚫 No commands found in "${categoryName}" category.\n\n` +
            `📂 Available Categories:\n` +
            `╒══════════════════╕\n` +
            `╞》 ${availableCategories.join(" ♡ ")}\n` +
            `╘══════════════════╛`
          );
        }

        filteredCommands.sort((a, b) =>
          a.localeCompare(b)
        );

        let msg =
          `✨ [ ${categoryName.toUpperCase()} COMMANDS ] ✨\n\n`;

        msg += `╒══════[ ${categoryName.toUpperCase()} ]\n`;
        msg += `╞》 ${filteredCommands.join(" ♡ ")}\n`;
        msg += `╘══════════════════╛\n\n`;

        msg += `╭‣ 📂 Category: ${categoryName}\n`;
        msg += `├‣ 📌 Total: ${filteredCommands.length}\n`;
        msg += `╰‣ ⚡ Prefix: ${prefix}`;

        return sendHelp(msg);
      }

      
      const commandName = args[0]
        .toLowerCase()
        .trim();

      let command = commands.get(commandName);

      if (!command && aliases) {
        const aliasTarget = aliases.get(commandName);

        if (aliasTarget) {
          command = commands.get(aliasTarget);
        }
      }

      if (!command) {
        return message.reply(
          `❌ Command "${commandName}" not found.\n\n` +
          `Use ${prefix}help to see all commands.`
        );
      }

      const config = command.config;

      const guide =
        config.guide?.en ||
        "No guide available.";

      const usage = guide
        .replace(/{pn}/g, prefix)
        .replace(/{n}/g, config.name);

      let commandAliases = "None";

      if (
        Array.isArray(config.aliases) &&
        config.aliases.length
      ) {
        commandAliases =
          config.aliases.join(", ");
      } else if (aliases) {
        const foundAliases = [];

        for (const [alias, target] of aliases) {
          if (
            target === config.name &&
            !foundAliases.includes(alias)
          ) {
            foundAliases.push(alias);
          }
        }

        if (foundAliases.length) {
          commandAliases =
            foundAliases.join(", ");
        }
      }

      let msg =
        `✨ [ ${config.name.toUpperCase()} ] ✨\n\n`;

      msg += `╭─── 📜 INFORMATION ───╮\n`;
      msg += `│ 🏷 Name: ${config.name}\n`;
      msg += `│ 📝 Description: ${
        config.longDescription?.en ||
        config.shortDescription?.en ||
        "No description"
      }\n`;
      msg += `│ 📂 Category: ${
        config.category || "None"
      }\n`;
      msg += `│ 🌐 Aliases: ${commandAliases}\n`;
      msg += `│ 👤 Author: ${
        config.author || "Unknown"
      }\n`;
      msg += `│ ⚙ Version: ${
        config.version || "1.0"
      }\n`;
      msg += `│ ⏳ Cooldown: ${
        config.countDown || 1
      }s\n`;
      msg += `│ 🔐 Permission: ${
        config.role ?? 0
      }\n`;
      msg += `╰───────────────────╯\n\n`;

      msg += `📖 Usage:\n${usage}\n\n`;

      msg += `╭‣ Total Commands: ${commands.size}\n`;
      msg += `╰‣ Prefix: ${prefix}`;

      return sendHelp(msg);

    } catch (error) {
      console.error("[HELP ERROR]", error);

      return message.reply(
        `❌ Error: ${error.message}`
      );
    }
  }
};
