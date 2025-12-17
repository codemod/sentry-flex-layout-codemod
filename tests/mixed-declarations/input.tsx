import styled from 'styled-components';

// Styled flex component with non-flex properties (they will be dropped)
const MixedDiv = styled("div")`
  display: flex;
  justify-content: flex-end;
  background-color: blue;
  padding: 20px;
`;

// Another flex component
const AnotherFlex = styled("div")`
  display: flex;
  gap: 8px;
  flex-direction: column;
`;

function MyComponent() {
  return (
    <MixedDiv>
      <span>Item 1</span>
      <span>Item 2</span>
    </MixedDiv>
  );
}

function OtherComponent() {
  return (
    <AnotherFlex>
      <div>Child A</div>
      <div>Child B</div>
    </AnotherFlex>
  );
}
