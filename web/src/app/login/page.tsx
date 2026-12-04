'use client';

import type { JSX } from 'react';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import { LoginForm } from '@/components/LoginForm';
import { RedirectIfAuthenticated } from '@/components/RedirectIfAuthenticated';

export default function LoginPage(): JSX.Element {
  return (
    <RedirectIfAuthenticated>
      <Container className="py-5">
        <Row className="justify-content-center">
          <Col md={8} lg={5} xl={4}>
            <Card>
              <Card.Body className="p-4">
                <h1 className="h4 mb-4">Catálogo de Productos UPC</h1>
                <LoginForm />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </RedirectIfAuthenticated>
  );
}
