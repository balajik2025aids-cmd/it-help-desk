const User = require('../models/User');
const Ticket = require('../models/Ticket');
const KnowledgeBase = require('../models/KnowledgeBase');
const { loadLocalKnowledgeBase } = require('../services/ragService');

/**
 * Populate KnowledgeBase, demo accounts (user/agent/admin), and sample tickets
 * when those collections are empty. Safe to call multiple times.
 */
const seedDemoDataIfEmpty = async () => {
  const kbCount = await KnowledgeBase.countDocuments();
  if (kbCount === 0) {
    const docs = loadLocalKnowledgeBase();
    await KnowledgeBase.insertMany(docs);
    console.log(`Inserted ${docs.length} knowledge base articles.`);
  }

  const demoUsers = [
    {
      name: 'Alice Employee',
      email: 'user@helpdesk.com',
      password: 'Password123!',
      role: 'user'
    },
    {
      name: 'Bob IT Agent',
      email: 'agent@helpdesk.com',
      password: 'Password123!',
      role: 'agent'
    },
    {
      name: 'Carol Admin',
      email: 'admin@helpdesk.com',
      password: 'Password123!',
      role: 'admin'
    }
  ];

  const createdUsers = {};
  for (const userData of demoUsers) {
    let existing = await User.findOne({ email: userData.email });
    if (!existing) {
      existing = await User.create(userData);
      console.log(`Created ${userData.role} account: ${userData.email}`);
    }
    createdUsers[userData.role] = existing;
  }

  const ticketCount = await Ticket.countDocuments();
  if (ticketCount === 0 && createdUsers.user && createdUsers.agent) {
    const sampleTickets = [
      {
        user: createdUsers.user._id,
        userName: createdUsers.user.name,
        email: createdUsers.user.email,
        issueTitle: 'Office Wi-Fi keeps dropping every 10 minutes',
        issueDescription: 'My Windows 11 laptop disconnects from Corp-WiFi frequently and shows No Internet, Secured.',
        category: 'Network',
        priority: 'High',
        status: 'In Progress',
        assignedAgent: createdUsers.agent._id,
        resolutionNotes: 'Asked user to flush DNS and checking wireless driver version.'
      },
      {
        user: createdUsers.user._id,
        userName: createdUsers.user.name,
        email: createdUsers.user.email,
        issueTitle: '3rd Floor Printer shows Offline status',
        issueDescription: 'All print jobs sent to HP-LaserJet-3F remain stuck in queue and printer status shows Offline.',
        category: 'Hardware',
        priority: 'Medium',
        status: 'Open'
      },
      {
        user: createdUsers.user._id,
        userName: createdUsers.user.name,
        email: createdUsers.user.email,
        issueTitle: 'Unable to install Docker Desktop due to permission error',
        issueDescription: 'Installer fails with access denied when attempting to configure local administrator group.',
        category: 'Software',
        priority: 'Low',
        status: 'Resolved',
        assignedAgent: createdUsers.agent._id,
        resolutionNotes: 'Granted temporary elevation via Software Center and verified installation.'
      },
      {
        user: createdUsers.user._id,
        userName: createdUsers.user.name,
        email: createdUsers.user.email,
        issueTitle: 'Locked out of SSO portal after password change',
        issueDescription: 'Account shows locked after multiple attempts on mobile Outlook app.',
        category: 'Account & Access',
        priority: 'Critical',
        status: 'Open'
      }
    ];

    await Ticket.insertMany(sampleTickets);
    console.log(`Inserted ${sampleTickets.length} sample support tickets.`);
  }
};

module.exports = {
  seedDemoDataIfEmpty
};
