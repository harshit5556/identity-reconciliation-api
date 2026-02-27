const pool = require('../config/database');

class ContactModel {
 
    // Find contacts by email or phone number
  static async findByEmailOrPhone(email, phoneNumber) {
    const query = `
      SELECT * FROM "Contacts" 
      WHERE (email = $1 OR "phoneNumber" = $2) 
      AND "deletedAt" IS NULL
      ORDER BY "createdAt" ASC
    `;
    
    const result = await pool.query(query, [email, phoneNumber]);
    return result.rows;
  }

  // Find all linked contacts (primary and all secondaries)
  static async findAllLinkedContacts(primaryId) {
    const query = `
      SELECT * FROM "Contacts" 
      WHERE (id = $1 OR "linkedId" = $1) 
      AND "deletedAt" IS NULL
      ORDER BY "createdAt" ASC
    `;
    
    const result = await pool.query(query, [primaryId]);
    return result.rows;
  }

  // Create new contact
  static async create(email, phoneNumber, linkedId, linkPrecedence = 'primary') {
    const query = `
      INSERT INTO "Contacts" (email, "phoneNumber", "linkedId", "linkPrecedence", "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, NOW(), NOW())
      RETURNING *
    `;
    
    const result = await pool.query(query, [
      email,
      phoneNumber,
      linkedId,
      linkPrecedence
    ]);
    
    return result.rows[0];
  }

  // Update contact to secondary
  static async updateToSecondary(contactId, linkedId) {
    const query = `
      UPDATE "Contacts" 
      SET "linkedId" = $1, "linkPrecedence" = 'secondary', "updatedAt" = NOW()
      WHERE id = $2
      RETURNING *
    `;
    
    const result = await pool.query(query, [linkedId, contactId]);
    return result.rows[0];
  }

  // Update all secondaries to point to new primary
  static async updateSecondariesToNewPrimary(oldPrimaryId, newPrimaryId) {
    const query = `
      UPDATE "Contacts" 
      SET "linkedId" = $1, "updatedAt" = NOW()
      WHERE "linkedId" = $2
    `;
    
    await pool.query(query, [newPrimaryId, oldPrimaryId]);
  }
}

module.exports = ContactModel;