import 'dotenv/config';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import Empleado from '../models/Empleado.js';

const seedEmpleados = async () => {
  try {
    await connectDB();

    const salt = await bcrypt.genSalt(10);
    const passwordAdmin = await bcrypt.hash('admin123', salt);
    const passwordOperador = await bcrypt.hash('operador123', salt);

    const empleadosIniciales = [
      {
        numero_empleado: 1001,
        nombre: 'Ian',
        apellido: 'Administrador',
        turno: 'Matutino',
        rol: 'Administrador',
        password: passwordAdmin,
        correo: '0271531@up.edu.mx'
      },
      {
        numero_empleado: 2001,
        nombre: 'Carlos',
        apellido: 'Operador',
        turno: 'Vespertino',
        rol: 'Operador',
        password: passwordOperador
      }
    ];

    for (const emp of empleadosIniciales) {
      await Empleado.findOneAndUpdate(
        { numero_empleado: emp.numero_empleado },
        emp,
        { upsert: true, new: true }
      );
    }

    console.log('Empleados iniciales guardados en MongoDB Atlas');
    process.exit(0);
  } catch (error) {
    console.error(`Error ejecutando seed: ${error.message}`);
    process.exit(1);
  }
};

seedEmpleados();