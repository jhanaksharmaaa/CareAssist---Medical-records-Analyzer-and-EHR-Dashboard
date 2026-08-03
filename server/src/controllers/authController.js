import User from '../models/User.js';
import Patient from '../models/Patient.js';

export async function register(req, res) {
  try {
    const { email, username, password, firstName, lastName, phoneNumber, role, dateOfBirth, gender } = req.body;

    const normalizedEmail = (email || '').toLowerCase().trim();
    const normalizedUsername = (
      username || (normalizedEmail ? normalizedEmail.split('@')[0] : '')
    ).toLowerCase().trim();

    if (!normalizedEmail || !normalizedUsername || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    if (role && !['caregiver', 'healthcare_provider', 'patient', 'doctor'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role selected' });
    }
    if (role === 'patient' && (!dateOfBirth || !gender)) {
      return res.status(400).json({ error: 'Patients must provide their date of birth and gender' });
    }

    const exists = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });
    if (exists) {
      return res.status(409).json({ error: 'Email or username already in use' });
    }

    const user = new User({
      email: normalizedEmail,
      username: normalizedUsername,
      firstName,
      lastName,
      phoneNumber: phoneNumber || '',
      role: role || 'caregiver',
    });
    user.setPassword(password);
    user.isVerified = true;
    await user.save();

    // Patients automatically get their own medical profile.
    if (user.role === 'patient') {
      await new Patient({
        user: user._id,
        firstName,
        lastName,
        dateOfBirth: new Date(dateOfBirth),
        gender,
        phoneNumber: phoneNumber || '',
        email: normalizedEmail,
      }).save();
    }

    return res.status(201).json({
      message: 'Account created successfully',
      token: user.generateToken(),
      user: user.toJSON(),
    });
  } catch (err) {
    console.error('[auth] register error:', err);
    return res.status(500).json({ error: 'Registration failed' });
  }
}

export async function login(req, res) {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/username and password are required' });
    }

    const user = await User.findOne({
      $or: [{ email: identifier.toLowerCase().trim() }, { username: identifier.toLowerCase().trim() }],
    });

    if (!user || !user.checkPassword(password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    user.lastLogin = new Date();
    await user.save();

    return res.json({
      message: 'Login successful',
      token: user.generateToken(),
      user: user.toJSON(),
    });
  } catch (err) {
    console.error('[auth] login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  return res.json({ user: user.toJSON() });
}
