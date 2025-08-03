import bcrypt from 'bcrypt';

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export async function sendVerificationEmail(email: string, userId: string): Promise<void> {
  // For now, just log - in production you'd use SendGrid or similar
  console.log(`Verification email would be sent to ${email} for user ${userId}`);
  // TODO: Implement actual email sending
}

export async function sendVerificationSMS(phone: string, userId: string): Promise<void> {
  // For now, just log - in production you'd use Twilio or similar
  console.log(`Verification SMS would be sent to ${phone} for user ${userId}`);
  // TODO: Implement actual SMS sending
}