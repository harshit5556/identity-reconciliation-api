const ContactModel = require('../models/contact');

class ContactService {
  static async identify(data) {
    const { email, phoneNumber } = data;

    // Find existing contacts
    const existingContacts = await ContactModel.findByEmailOrPhone(
      email,
      phoneNumber
    );

    // Case 1: No existing contacts - create new primary contact
    if (existingContacts.length === 0) {
      const newContact = await ContactModel.create(
        email,
        phoneNumber,
        null,
        'primary'
      );
      
      return this.buildResponse([newContact]);
    }

    // Get all primary contacts from existing matches
    const primaryContacts = existingContacts.filter(
      (c) => c.linkPrecedence === 'primary' 
    );
    
    const secondaryContacts = existingContacts.filter(
      (c) => c.linkPrecedence === 'secondary'
    );

    let primaryContact;

    // Case 2: Single primary contact exists
    if (primaryContacts.length === 1) {
      primaryContact = primaryContacts[0];
      
      // Check if we need to create a secondary contact
      const needNewSecondary = this.needsNewSecondaryContact(
        existingContacts,
        email,
        phoneNumber
      );

      if (needNewSecondary) {
        await ContactModel.create(
          email,
          phoneNumber,
          primaryContact.id,
          'secondary'
        );
      }
    }
    // Case 3: Multiple primary contacts (need to consolidate)
    else if (primaryContacts.length > 1) {
     
      // Find the oldest primary contact
      primaryContact = primaryContacts.reduce((oldest, current) =>
        new Date(current.createdAt) < new Date(oldest.createdAt) ? current : oldest
      );

      // Convert other primaries to secondaries
      for (const contact of primaryContacts) {
        if (contact.id !== primaryContact.id) {
          await ContactModel.updateToSecondary(contact.id, primaryContact.id);
          
          // Update all its secondaries to point to the new primary
          await ContactModel.updateSecondariesToNewPrimary(
            contact.id,
            primaryContact.id
          );
        }
      }

      // Check if we need to create a new secondary
      const needNewSecondary = this.needsNewSecondaryContact(
        existingContacts,
        email,
        phoneNumber
      );

      if (needNewSecondary) {
        await ContactModel.create(
          email,
          phoneNumber,
          primaryContact.id,
          'secondary'
        );
      }
    }
    // Case 4: Only secondary contacts exist
    else {
     
     
      // Get the linked primary contact
      const linkedPrimaryId = secondaryContacts[0].linkedId;
      const allLinkedContacts = await ContactModel.findAllLinkedContacts(
        linkedPrimaryId
      );
      
      primaryContact = allLinkedContacts.find(
        (c) => c.linkPrecedence === 'primary'
      );

      // Check if we need to create a new secondary
      const needNewSecondary = this.needsNewSecondaryContact(
        allLinkedContacts,
        email,
        phoneNumber
      );

      if (needNewSecondary) {
        await ContactModel.create(
          email,
          phoneNumber,
          primaryContact.id,
          'secondary'
        );
      }
    }

    // Get all linked contacts for the response
    const allLinkedContacts = await ContactModel.findAllLinkedContacts(
      primaryContact.id
    );

    return this.buildResponse(allLinkedContacts);
  }

  // Helper: Check if we need to create a new secondary contact
  static needsNewSecondaryContact(existingContacts, email, phoneNumber) {
  
    // Don't create if both email and phone are missing
    if (!email && !phoneNumber) {
      return false;
    }

    // Check if exact match already exists
    const exactMatch = existingContacts.find(
      (c) =>
        (email ? c.email === email : true) &&
        (phoneNumber ? c.phoneNumber === phoneNumber : true)  
    );

    if (exactMatch) {
      return false;
    }

    // Check if this is truly new information
    const hasEmail = existingContacts.some((c) => c.email === email);
    const hasPhone = existingContacts.some(
      (c) => c.phoneNumber === phoneNumber  // camelCase from DB
    );

    // Create new secondary if we have new information
    return (email && !hasEmail) || (phoneNumber && !hasPhone);
  }

  // Helper: Build the response object
  static buildResponse(contacts) {
    const primaryContact = contacts.find(
      (c) => c.linkPrecedence === 'primary'
    );
    
    const secondaryContacts = contacts.filter(
      (c) => c.linkPrecedence === 'secondary'
    );

    // Get unique emails
    const emails = [
      ...new Set(
        contacts.filter((c) => c.email).map((c) => c.email)
      )
    ];
    
    // Get unique phone numbers
    const phoneNumbers = [
      ...new Set(
        contacts
          .filter((c) => c.phoneNumber)  
          .map((c) => c.phoneNumber)
      )
    ];

    return {
      contact: {
        primaryContactId: primaryContact.id,
        emails,
        phoneNumbers,
        secondaryContactIds: secondaryContacts.map((c) => c.id)
      }
    };
  }
}

module.exports = ContactService;